package com.fitzone.service;

import com.fitzone.entity.Member;
import com.fitzone.entity.Membership;
import com.fitzone.entity.MembershipPlan;
import com.fitzone.entity.Payment;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.MembershipPlanRepository;
import com.fitzone.repository.MembershipRepository;
import com.fitzone.repository.PaymentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

@Service
public class MembershipService {
    private final MembershipRepository membershipRepo;
    private final MemberRepository memberRepo;
    private final MembershipPlanRepository planRepo;
    private final PaymentRepository paymentRepo;
    private final NotificationService notificationService;

    public MembershipService(
            MembershipRepository membershipRepo,
            MemberRepository memberRepo,
            MembershipPlanRepository planRepo,
            PaymentRepository paymentRepo,
            NotificationService notificationService) {
        this.membershipRepo = membershipRepo;
        this.memberRepo = memberRepo;
        this.planRepo = planRepo;
        this.paymentRepo = paymentRepo;
        this.notificationService = notificationService;
    }

    public Membership.Status evaluateStatus(LocalDate endDate) {
        long daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), endDate);
        if (daysLeft < 0) return Membership.Status.EXPIRED;
        if (daysLeft <= 7) return Membership.Status.EXPIRING_SOON;
        return Membership.Status.ACTIVE;
    }

    @Transactional
    public int refreshAllStatuses() {
        int changed = 0;
        for (Membership ms : membershipRepo.findAll()) {
            if (ms.getStatus() == Membership.Status.CANCELLED) continue;
            Membership.Status expected = evaluateStatus(ms.getEndDate());
            if (ms.getStatus() != expected) {
                ms.setStatus(expected);
                membershipRepo.save(ms);
                changed++;
            }
        }
        return changed;
    }

    @Transactional
    public Membership activateOrRenew(
            Long memberId,
            Long planId,
            LocalDate startDate,
            LocalDate customEndDate,
            Payment.Method paymentMethod,
            boolean recordPayment) {

        Member member = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        MembershipPlan plan = planRepo.findById(planId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Membership plan not found"));

        if (paymentMethod == Payment.Method.ONLINE && recordPayment) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Online payments must go through gateway signature verification before activation");
        }

        LocalDate start = startDate != null ? startDate : LocalDate.now();
        LocalDate end = customEndDate != null
                ? customEndDate
                : (plan.getDurationMonths() > 0 ? start.plusMonths(plan.getDurationMonths()) : start.plusMonths(1));

        // Mark older active/expiring memberships superseded
        List<Membership> prior = membershipRepo.findByMemberIdOrderByStartDateDesc(memberId);
        for (Membership old : prior) {
            if (old.getStatus() == Membership.Status.ACTIVE || old.getStatus() == Membership.Status.EXPIRING_SOON) {
                old.setStatus(Membership.Status.EXPIRED);
                membershipRepo.save(old);
            }
        }

        Membership ms = new Membership();
        ms.setMember(member);
        ms.setPlan(plan);
        ms.setStartDate(start);
        ms.setEndDate(end);
        ms.setStatus(evaluateStatus(end));
        ms.setPaymentStatus(Membership.PaymentStatus.PAID);
        Membership saved = membershipRepo.save(ms);

        if (recordPayment) {
            Payment payment = new Payment();
            payment.setReceiptNumber("FZ-" + LocalDate.now().getYear() + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
            payment.setMember(member);
            payment.setMembership(saved);
            payment.setPlan(plan);
            payment.setAmount(plan.getPrice());
            payment.setPaymentMethod(paymentMethod != null ? paymentMethod : Payment.Method.CASH);
            payment.setPaymentStatus(Payment.Status.PAID);
            payment.setPaidAt(LocalDateTime.now());
            payment.setTransactionRef(paymentMethod == Payment.Method.UPI ? "UPI-" + System.currentTimeMillis() : "COUNTER-CASH");
            paymentRepo.save(payment);
        }

        notificationService.sendRenewalConfirmation(member, saved);
        return saved;
    }
}
