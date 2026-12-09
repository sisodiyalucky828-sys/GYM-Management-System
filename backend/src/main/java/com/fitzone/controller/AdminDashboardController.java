package com.fitzone.controller;

import com.fitzone.entity.Attendance;
import com.fitzone.entity.Membership;
import com.fitzone.entity.Payment;
import com.fitzone.repository.AttendanceRepository;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.MembershipRepository;
import com.fitzone.repository.PaymentRepository;
import com.fitzone.service.MembershipService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.TextStyle;
import java.util.*;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {
    private final MemberRepository memberRepo;
    private final MembershipRepository membershipRepo;
    private final AttendanceRepository attendanceRepo;
    private final PaymentRepository paymentRepo;
    private final MembershipService membershipService;

    public AdminDashboardController(
            MemberRepository memberRepo,
            MembershipRepository membershipRepo,
            AttendanceRepository attendanceRepo,
            PaymentRepository paymentRepo,
            MembershipService membershipService) {
        this.memberRepo = memberRepo;
        this.membershipRepo = membershipRepo;
        this.attendanceRepo = attendanceRepo;
        this.paymentRepo = paymentRepo;
        this.membershipService = membershipService;
    }

    @GetMapping
    public Map<String, Object> getDashboardStats() {
        membershipService.refreshAllStatuses();
        LocalDate today = LocalDate.now();
        YearMonth currentYm = YearMonth.now();

        long totalMembers = memberRepo.count();
        long activeMembers = membershipRepo.countByStatusIn(List.of(Membership.Status.ACTIVE, Membership.Status.EXPIRING_SOON));
        long expiredMemberships = membershipRepo.countByStatus(Membership.Status.EXPIRED);
        long newMembers = memberRepo.countByJoiningDateGreaterThanEqual(today.minusDays(30));
        long todaysAttendance = attendanceRepo.countByAttendanceDate(today);
        long upcomingExpirations = membershipRepo.countByStatus(Membership.Status.EXPIRING_SOON);

        List<Payment> monthPaid = paymentRepo.findByPaymentStatusAndPaidAtBetween(
                Payment.Status.PAID,
                currentYm.atDay(1).atStartOfDay(),
                currentYm.atEndOfMonth().atTime(23, 59, 59));
        BigDecimal monthlyRevenue = monthPaid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Payment> pendingPayments = paymentRepo.findByPaymentStatusOrderByCreatedAtDesc(Payment.Status.PENDING);
        long pendingCount = paymentRepo.countByPaymentStatusIn(List.of(Payment.Status.PENDING, Payment.Status.PENDING_VERIFICATION));
        BigDecimal pendingAmt = pendingPayments.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        // Revenue Chart (last 6 months)
        List<Map<String, Object>> revenueChart = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = currentYm.minusMonths(i);
            List<Payment> paid = paymentRepo.findByPaymentStatusAndPaidAtBetween(
                    Payment.Status.PAID,
                    ym.atDay(1).atStartOfDay(),
                    ym.atEndOfMonth().atTime(23, 59, 59));
            BigDecimal sum = paid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            revenueChart.add(Map.of(
                    "label", ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "revenue", sum
            ));
        }

        // Daily Attendance Chart (last 7 days)
        List<Map<String, Object>> attendanceChart = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate d = today.minusDays(i);
            attendanceChart.add(Map.of(
                    "label", d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.ENGLISH),
                    "checkIns", attendanceRepo.countByAttendanceDate(d)
            ));
        }

        // Plan breakdown
        Map<String, Long> planCounts = new LinkedHashMap<>();
        for (Membership ms : membershipRepo.findByStatusInOrderByEndDateAsc(List.of(Membership.Status.ACTIVE, Membership.Status.EXPIRING_SOON))) {
            planCounts.merge(ms.getPlan().getName(), 1L, Long::sum);
        }
        List<Map<String, Object>> planBreakdown = planCounts.entrySet().stream()
                .map(e -> Map.<String, Object>of("planName", e.getKey(), "count", e.getValue()))
                .toList();

        List<Map<String, Object>> currentlyInside = attendanceRepo.findByStatusOrderByCheckInTimeDesc(Attendance.Status.CHECKED_IN)
                .stream()
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "memberId", a.getMember().getId(),
                        "memberName", a.getMember().getFullName(),
                        "checkInTime", a.getCheckInTime().toString()))
                .toList();

        List<Map<String, Object>> expiringSoonList = membershipRepo.findByStatusOrderByEndDateAsc(Membership.Status.EXPIRING_SOON)
                .stream()
                .map(ms -> Map.<String, Object>of(
                        "membershipId", ms.getId(),
                        "memberId", ms.getMember().getId(),
                        "memberName", ms.getMember().getFullName(),
                        "planName", ms.getPlan().getName(),
                        "endDate", ms.getEndDate().toString()))
                .toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalMembers", totalMembers);
        result.put("activeMembers", activeMembers);
        result.put("expiredMemberships", expiredMemberships);
        result.put("newMembers", newMembers);
        result.put("todaysAttendance", todaysAttendance);
        result.put("monthlyRevenue", monthlyRevenue);
        result.put("pendingPaymentsCount", pendingCount);
        result.put("pendingPaymentsAmount", pendingAmt);
        result.put("upcomingExpirations", upcomingExpirations);
        result.put("revenueChart", revenueChart);
        result.put("attendanceChart", attendanceChart);
        result.put("planBreakdown", planBreakdown);
        result.put("currentlyInside", currentlyInside);
        result.put("expiringSoonList", expiringSoonList);
        return result;
    }
}
