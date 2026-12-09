package com.fitzone.service;

import com.fitzone.entity.Member;
import com.fitzone.entity.Membership;
import com.fitzone.entity.MembershipPlan;
import com.fitzone.entity.Payment;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.MembershipPlanRepository;
import com.fitzone.repository.PaymentRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentGatewayService {
    private final PaymentRepository paymentRepo;
    private final MemberRepository memberRepo;
    private final MembershipPlanRepository planRepo;
    private final MembershipService membershipService;

    @Value("${fitzone.payment.gateway-secret}")
    private String gatewaySecret;

    @Value("${fitzone.payment.razorpay-key-id:}")
    private String razorpayKeyId;

    @Value("${fitzone.payment.razorpay-key-secret:}")
    private String razorpayKeySecret;

    public PaymentGatewayService(
            PaymentRepository paymentRepo,
            MemberRepository memberRepo,
            MembershipPlanRepository planRepo,
            MembershipService membershipService) {
        this.paymentRepo = paymentRepo;
        this.memberRepo = memberRepo;
        this.planRepo = planRepo;
        this.membershipService = membershipService;
    }

    @Transactional
    public Map<String, Object> initiateOnlineOrder(Long memberId, Long planId, BigDecimal amount) {
        Member member = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        MembershipPlan plan = planId != null
                ? planRepo.findById(planId).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan not found"))
                : null;

        BigDecimal orderAmount = amount != null && amount.compareTo(BigDecimal.ZERO) > 0
                ? amount
                : (plan != null ? plan.getPrice() : BigDecimal.ZERO);
        if (orderAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment amount must be greater than zero");
        }

        String orderId = "order_fz_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        Payment payment = new Payment();
        payment.setReceiptNumber("FZ-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        payment.setMember(member);
        payment.setPlan(plan);
        payment.setAmount(orderAmount);
        payment.setPaymentMethod(Payment.Method.ONLINE);
        // CRITICAL: Never mark an online payment PAID until cryptographic gateway verification succeeds
        payment.setPaymentStatus(Payment.Status.PENDING_VERIFICATION);
        payment.setGatewayOrderId(orderId);
        payment.setGatewayVerified(false);
        Payment saved = paymentRepo.save(payment);

        boolean usingRazorpay = razorpayKeyId != null && !razorpayKeyId.isBlank()
                && razorpayKeySecret != null && !razorpayKeySecret.isBlank();

        String sandboxPayId = "pay_fz_" + UUID.randomUUID().toString().replace("-", "").substring(0, 10);
        String activeSecret = usingRazorpay ? razorpayKeySecret : gatewaySecret;
        String sandboxSig = usingRazorpay ? "" : computeHmacHex(orderId + "|" + sandboxPayId, activeSecret);

        return Map.of(
                "paymentId", saved.getId(),
                "gatewayOrderId", orderId,
                "amount", orderAmount,
                "currency", "INR",
                "gatewayMode", usingRazorpay ? "RAZORPAY_TEST" : "SIGNED_SANDBOX_GATEWAY",
                "razorpayKeyId", razorpayKeyId != null ? razorpayKeyId : "",
                "sandboxPaymentId", sandboxPayId,
                "sandboxExpectedSignature", sandboxSig
        );
    }

    @Transactional(noRollbackFor = ApiException.class)
    public Payment verifyOnlineOrder(Long paymentId, String gatewayOrderId, String gatewayPaymentId, String gatewaySignature) {
        Payment payment = paymentRepo.findByGatewayOrderId(gatewayOrderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Gateway order not found"));

        if (!payment.getId().equals(paymentId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Payment ID mismatch for gateway order");
        }
        if (gatewayPaymentId == null || gatewayPaymentId.isBlank() || gatewaySignature == null || gatewaySignature.isBlank()) {
            payment.setPaymentStatus(Payment.Status.FAILED);
            paymentRepo.save(payment);
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing gateway payment ID or signature");
        }

        boolean usingRazorpay = razorpayKeySecret != null && !razorpayKeySecret.isBlank();
        String secret = usingRazorpay ? razorpayKeySecret : gatewaySecret;
        String expectedSignature = computeHmacHex(gatewayOrderId + "|" + gatewayPaymentId, secret);

        boolean valid = MessageDigest.isEqual(
                expectedSignature.getBytes(StandardCharsets.UTF_8),
                gatewaySignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );

        if (!valid) {
            payment.setPaymentStatus(Payment.Status.FAILED);
            payment.setGatewayPaymentId(gatewayPaymentId);
            payment.setGatewaySignature(gatewaySignature);
            payment.setGatewayVerified(false);
            paymentRepo.save(payment);
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Gateway HMAC signature verification failed! Payment marked FAILED and membership NOT activated.");
        }

        payment.setGatewayPaymentId(gatewayPaymentId);
        payment.setGatewaySignature(gatewaySignature);
        payment.setGatewayVerified(true);
        payment.setTransactionRef(gatewayPaymentId);
        payment.setPaymentStatus(Payment.Status.PAID);
        payment.setPaidAt(LocalDateTime.now());

        if (payment.getPlan() != null) {
            Membership ms = membershipService.activateOrRenew(
                    payment.getMember().getId(),
                    payment.getPlan().getId(),
                    LocalDate.now(),
                    null,
                    Payment.Method.ONLINE,
                    false
            );
            payment.setMembership(ms);
        }

        return paymentRepo.save(payment);
    }

    public static String computeHmacHex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(raw);
        } catch (Exception e) {
            throw new IllegalStateException("HMAC computation failed", e);
        }
    }
}
