package com.fitzone.controller;

import com.fitzone.entity.Membership;
import com.fitzone.entity.MembershipPlan;
import com.fitzone.entity.Payment;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MembershipPlanRepository;
import com.fitzone.repository.MembershipRepository;
import com.fitzone.service.MembershipService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
public class AdminMembershipController {
    private final MembershipPlanRepository planRepo;
    private final MembershipRepository membershipRepo;
    private final MembershipService membershipService;

    public AdminMembershipController(
            MembershipPlanRepository planRepo,
            MembershipRepository membershipRepo,
            MembershipService membershipService) {
        this.planRepo = planRepo;
        this.membershipRepo = membershipRepo;
        this.membershipService = membershipService;
    }

    @GetMapping("/api/plans")
    public List<MembershipPlan> getActivePlans() {
        return planRepo.findByActiveTrueOrderByDurationMonthsAsc();
    }

    @PostMapping("/api/admin/plans")
    public MembershipPlan createPlan(@RequestBody Map<String, Object> body) {
        MembershipPlan p = new MembershipPlan();
        p.setName(String.valueOf(body.get("name")).trim());
        p.setDurationMonths(Integer.parseInt(String.valueOf(body.getOrDefault("durationMonths", 1))));
        p.setPrice(new BigDecimal(String.valueOf(body.get("price"))));
        p.setDescription(body.get("description") != null ? String.valueOf(body.get("description")) : "");
        return planRepo.save(p);
    }

    @PutMapping("/api/admin/plans/{id}")
    public MembershipPlan updatePlan(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        MembershipPlan p = planRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan not found"));
        if (body.get("name") != null) p.setName(String.valueOf(body.get("name")));
        if (body.get("price") != null) p.setPrice(new BigDecimal(String.valueOf(body.get("price"))));
        if (body.get("durationMonths") != null) p.setDurationMonths(Integer.parseInt(String.valueOf(body.get("durationMonths"))));
        if (body.get("description") != null) p.setDescription(String.valueOf(body.get("description")));
        return planRepo.save(p);
    }

    @DeleteMapping("/api/admin/plans/{id}")
    public void deactivatePlan(@PathVariable Long id) {
        MembershipPlan p = planRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Plan not found"));
        p.setActive(false);
        planRepo.save(p);
    }

    @GetMapping("/api/admin/memberships")
    public List<Map<String, Object>> listMemberships(@RequestParam(defaultValue = "ALL") String filter) {
        membershipService.refreshAllStatuses();
        List<Membership> list = switch (filter.toUpperCase()) {
            case "ACTIVE" -> membershipRepo.findByStatusOrderByEndDateAsc(Membership.Status.ACTIVE);
            case "EXPIRING_SOON" -> membershipRepo.findByStatusOrderByEndDateAsc(Membership.Status.EXPIRING_SOON);
            case "EXPIRED" -> membershipRepo.findByStatusOrderByEndDateAsc(Membership.Status.EXPIRED);
            default -> membershipRepo.findAll();
        };

        LocalDate today = LocalDate.now();
        return list.stream().map(ms -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", ms.getId());
            map.put("memberId", ms.getMember().getId());
            map.put("memberName", ms.getMember().getFullName());
            map.put("memberPhone", ms.getMember().getPhone());
            map.put("planId", ms.getPlan().getId());
            map.put("planName", ms.getPlan().getName());
            map.put("startDate", ms.getStartDate().toString());
            map.put("endDate", ms.getEndDate().toString());
            map.put("daysRemaining", ChronoUnit.DAYS.between(today, ms.getEndDate()));
            map.put("status", ms.getStatus().name());
            return map;
        }).toList();
    }

    @PostMapping("/api/admin/memberships/renew")
    public Map<String, Object> renew(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Long planId = Long.valueOf(String.valueOf(body.get("planId")));
        LocalDate start = body.get("startDate") != null && !String.valueOf(body.get("startDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("startDate")))
                : LocalDate.now();
        LocalDate customEnd = body.get("customEndDate") != null && !String.valueOf(body.get("customEndDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("customEndDate")))
                : null;
        Payment.Method method = Payment.Method.valueOf(String.valueOf(body.getOrDefault("paymentMethod", "CASH")).toUpperCase());

        Membership ms = membershipService.activateOrRenew(memberId, planId, start, customEnd, method, true);
        return Map.of("id", ms.getId(), "status", ms.getStatus().name(), "endDate", ms.getEndDate().toString());
    }

    @PostMapping("/api/admin/memberships/refresh-statuses")
    public Map<String, Object> refreshStatuses() {
        return Map.of("updatedCount", membershipService.refreshAllStatuses());
    }
}
