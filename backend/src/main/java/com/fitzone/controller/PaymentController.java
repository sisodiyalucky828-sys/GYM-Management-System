package com.fitzone.controller;

import com.fitzone.entity.Member;
import com.fitzone.entity.MembershipPlan;
import com.fitzone.entity.Payment;
import com.fitzone.entity.User;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.MembershipPlanRepository;
import com.fitzone.repository.PaymentRepository;
import com.fitzone.service.PaymentGatewayService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@RestController
public class PaymentController {
    private final PaymentRepository paymentRepo;
    private final MemberRepository memberRepo;
    private final MembershipPlanRepository planRepo;
    private final PaymentGatewayService gatewayService;

    public PaymentController(
            PaymentRepository paymentRepo,
            MemberRepository memberRepo,
            MembershipPlanRepository planRepo,
            PaymentGatewayService gatewayService) {
        this.paymentRepo = paymentRepo;
        this.memberRepo = memberRepo;
        this.planRepo = planRepo;
        this.gatewayService = gatewayService;
    }

    @GetMapping("/api/admin/payments")
    public List<Map<String, Object>> list(@RequestParam(defaultValue = "ALL") String status) {
        List<Payment> list = "ALL".equalsIgnoreCase(status)
                ? paymentRepo.findAllByOrderByCreatedAtDesc()
                : paymentRepo.findByPaymentStatusOrderByCreatedAtDesc(Payment.Status.valueOf(status.toUpperCase()));
        return list.stream().map(this::toDto).toList();
    }

    @GetMapping("/api/admin/payments/revenue-summary")
    public Map<String, Object> revenueSummary() {
        YearMonth currentYm = YearMonth.now();
        List<Payment> monthPaid = paymentRepo.findByPaymentStatusAndPaidAtBetween(
                Payment.Status.PAID,
                currentYm.atDay(1).atStartOfDay(),
                currentYm.atEndOfMonth().atTime(23, 59, 59));
        BigDecimal monthlyTotal = monthPaid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Payment> yearPaid = paymentRepo.findByPaymentStatusAndPaidAtBetween(
                Payment.Status.PAID,
                LocalDate.of(currentYm.getYear(), 1, 1).atStartOfDay(),
                LocalDate.of(currentYm.getYear(), 12, 31).atTime(23, 59, 59));
        BigDecimal yearlyTotal = yearPaid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Map<String, Object>> chart = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentYm.minusMonths(i);
            List<Payment> paid = paymentRepo.findByPaymentStatusAndPaidAtBetween(
                    Payment.Status.PAID,
                    ym.atDay(1).atStartOfDay(),
                    ym.atEndOfMonth().atTime(23, 59, 59));
            BigDecimal sum = paid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            chart.add(Map.of(
                    "label", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "revenue", sum));
        }

        return Map.of("monthlyTotal", monthlyTotal, "yearlyTotal", yearlyTotal, "chart", chart);
    }

    @PostMapping("/api/admin/payments/offline")
    public Map<String, Object> recordOffline(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Member member = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        MembershipPlan plan = body.get("planId") != null
                ? planRepo.findById(Long.valueOf(String.valueOf(body.get("planId")))).orElse(null)
                : null;

        Payment.Method method = Payment.Method.valueOf(String.valueOf(body.getOrDefault("paymentMethod", "CASH")).toUpperCase());
        if (method == Payment.Method.ONLINE) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Online payments require gateway verification endpoint");
        }
        Payment.Status status = Payment.Status.valueOf(String.valueOf(body.getOrDefault("paymentStatus", "PAID")).toUpperCase());

        Payment p = new Payment();
        p.setReceiptNumber("FZ-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        p.setMember(member);
        p.setPlan(plan);
        p.setAmount(new BigDecimal(String.valueOf(body.get("amount"))));
        p.setPaymentMethod(method);
        p.setPaymentStatus(status);
        p.setTransactionRef(body.get("transactionRef") != null ? String.valueOf(body.get("transactionRef")) : method.name());
        if (status == Payment.Status.PAID) {
            p.setPaidAt(LocalDateTime.now());
        }
        return toDto(paymentRepo.save(p));
    }

    @PostMapping("/api/payments/online/initiate")
    public Map<String, Object> initiateOnline(@AuthenticationPrincipal User user, @RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        assertAdminOrOwningMember(user, memberId);
        Long planId = body.get("planId") != null ? Long.valueOf(String.valueOf(body.get("planId"))) : null;
        BigDecimal amount = body.get("amount") != null ? new BigDecimal(String.valueOf(body.get("amount"))) : null;
        return gatewayService.initiateOnlineOrder(memberId, planId, amount);
    }

    @PostMapping("/api/payments/online/verify")
    public Map<String, Object> verifyOnline(@AuthenticationPrincipal User user, @RequestBody Map<String, Object> body) {
        Long paymentId = Long.valueOf(String.valueOf(body.get("paymentId")));
        Payment existing = paymentRepo.findById(paymentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment not found"));
        assertAdminOrOwningMember(user, existing.getMember().getId());

        Payment verified = gatewayService.verifyOnlineOrder(
                paymentId,
                String.valueOf(body.getOrDefault("gatewayOrderId", "")),
                String.valueOf(body.getOrDefault("gatewayPaymentId", "")),
                String.valueOf(body.getOrDefault("gatewaySignature", ""))
        );
        return toDto(verified);
    }

    @GetMapping("/api/payments/{id}/receipt")
    public Map<String, Object> getReceipt(@AuthenticationPrincipal User user, @PathVariable Long id) {
        Payment p = paymentRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Receipt not found"));
        assertAdminOrOwningMember(user, p.getMember().getId());
        return toDto(p);
    }

    private void assertAdminOrOwningMember(User user, Long targetMemberId) {
        if (user.getRole() == User.Role.ADMIN) return;
        Member owned = memberRepo.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Member record not found"));
        if (!owned.getId().equals(targetMemberId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Access denied to another member's payment data");
        }
    }

    private Map<String, Object> toDto(Payment p) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", p.getId());
        map.put("receiptNumber", p.getReceiptNumber());
        map.put("memberId", p.getMember().getId());
        map.put("memberName", p.getMember().getFullName());
        map.put("memberPhone", p.getMember().getPhone());
        map.put("planName", p.getPlan() != null ? p.getPlan().getName() : "Membership");
        map.put("amount", p.getAmount());
        map.put("paymentMethod", p.getPaymentMethod().name());
        map.put("paymentStatus", p.getPaymentStatus().name());
        map.put("transactionRef", p.getTransactionRef());
        map.put("gatewayOrderId", p.getGatewayOrderId());
        map.put("gatewayPaymentId", p.getGatewayPaymentId());
        map.put("gatewayVerified", p.isGatewayVerified());
        map.put("paidAt", p.getPaidAt() != null ? p.getPaidAt().toString() : null);
        return map;
    }
}
