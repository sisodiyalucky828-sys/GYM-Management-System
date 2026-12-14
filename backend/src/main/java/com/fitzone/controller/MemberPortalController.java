package com.fitzone.controller;

import com.fitzone.entity.*;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.*;
import com.fitzone.service.AccountValidationService;
import com.fitzone.service.MembershipService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.*;

@RestController
@RequestMapping("/api/member")
public class MemberPortalController {
    private final MemberRepository memberRepo;
    private final UserRepository userRepo;
    private final MembershipRepository membershipRepo;
    private final AttendanceRepository attendanceRepo;
    private final PaymentRepository paymentRepo;
    private final TrainerAssignmentRepository assignmentRepo;
    private final NotificationLogRepository notificationRepo;
    private final ExerciseRepository exerciseRepo;
    private final FitnessProgressRepository progressRepo;
    private final MembershipService membershipService;
    private final AccountValidationService validationService;

    @Value("${fitzone.uploads-dir:uploads}")
    private String uploadsDir;

    public MemberPortalController(
            MemberRepository memberRepo,
            UserRepository userRepo,
            MembershipRepository membershipRepo,
            AttendanceRepository attendanceRepo,
            PaymentRepository paymentRepo,
            TrainerAssignmentRepository assignmentRepo,
            NotificationLogRepository notificationRepo,
            ExerciseRepository exerciseRepo,
            FitnessProgressRepository progressRepo,
            MembershipService membershipService,
            AccountValidationService validationService) {
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
        this.membershipRepo = membershipRepo;
        this.attendanceRepo = attendanceRepo;
        this.paymentRepo = paymentRepo;
        this.assignmentRepo = assignmentRepo;
        this.notificationRepo = notificationRepo;
        this.exerciseRepo = exerciseRepo;
        this.progressRepo = progressRepo;
        this.membershipService = membershipService;
        this.validationService = validationService;
    }

    private Member requireOwnMember(User user) {
        return memberRepo.findByUserId(user.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member profile not linked to user"));
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@AuthenticationPrincipal User user) {
        membershipService.refreshAllStatuses();
        Member m = requireOwnMember(user);
        Membership ms = membershipRepo.findFirstByMemberIdOrderByEndDateDesc(m.getId()).orElse(null);
        long daysRemaining = ms != null ? ChronoUnit.DAYS.between(LocalDate.now(), ms.getEndDate()) : -1;

        YearMonth ym = YearMonth.now();
        long monthlyVisits = attendanceRepo.countByMemberIdAndAttendanceDateBetween(m.getId(), ym.atDay(1), ym.atEndOfMonth());
        long totalVisits = attendanceRepo.findByMemberIdOrderByCheckInTimeDesc(m.getId()).size();

        TrainerAssignment ta = assignmentRepo.findFirstByMemberIdAndActiveTrueOrderByAssignedAtDesc(m.getId()).orElse(null);
        List<NotificationLog> notifs = notificationRepo.findByMemberIdOrderByCreatedAtDesc(m.getId())
                .stream()
                .filter(n -> n.getRecipientRole() == NotificationLog.RecipientRole.MEMBER)
                .toList();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("member", memberDto(m));
        out.put("daysRemaining", daysRemaining);
        out.put("monthlyVisits", monthlyVisits);
        out.put("totalVisits", totalVisits);

        if (ms != null) {
            out.put("membership", Map.of(
                    "id", ms.getId(),
                    "planName", ms.getPlan().getName(),
                    "startDate", ms.getStartDate().toString(),
                    "endDate", ms.getEndDate().toString(),
                    "status", ms.getStatus().name()
            ));
        }
        if (ta != null) {
            out.put("trainer", Map.of(
                    "trainerName", ta.getTrainer().getFullName(),
                    "specialization", ta.getTrainer().getSpecialization(),
                    "trainerPhone", ta.getTrainer().getPhone(),
                    "scheduleSlot", ta.getScheduleSlot()
            ));
        }
        if (m.getAssignedWorkoutPlan() != null) {
            WorkoutPlan wp = m.getAssignedWorkoutPlan();
            out.put("workoutPlan", Map.of(
                    "id", wp.getId(),
                    "title", wp.getTitle(),
                    "goal", wp.getGoal(),
                    "difficulty", wp.getDifficulty().name(),
                    "weeklySchedule", wp.getWeeklySchedule()
            ));
        }
        out.put("recentNotifications", notifs.stream().limit(5).map(this::notifDto).toList());
        return out;
    }

    @PutMapping("/profile")
    public Map<String, Object> updateProfile(@AuthenticationPrincipal User user, @RequestBody Map<String, String> body) {
        Member m = requireOwnMember(user);
        if (body.get("fullName") != null && !body.get("fullName").isBlank()) {
            m.setFullName(body.get("fullName").trim());
            user.setFullName(m.getFullName());
            userRepo.save(user);
        }
        if (body.get("phone") != null && !body.get("phone").isBlank()) {
            String newPhone = body.get("phone").trim();
            validationService.validateUniquePhone(newPhone, m.getId());
            m.setPhone(newPhone);
        }
        if (body.get("address") != null) m.setAddress(body.get("address"));
        if (body.get("emergencyContact") != null) m.setEmergencyContact(body.get("emergencyContact"));
        return memberDto(memberRepo.save(m));
    }

    @PostMapping("/profile/photo")
    public Map<String, Object> uploadMyPhoto(@AuthenticationPrincipal User user, @RequestParam("photo") MultipartFile file) throws IOException {
        Member m = requireOwnMember(user);
        String ext = Optional.ofNullable(file.getOriginalFilename())
                .filter(f -> f.contains("."))
                .map(f -> f.substring(f.lastIndexOf(".")))
                .orElse(".jpg");
        Path dir = Path.of(uploadsDir, "members").toAbsolutePath().normalize();
        Files.createDirectories(dir);
        String filename = "member-" + m.getId() + "-" + System.currentTimeMillis() + ext;
        Files.copy(file.getInputStream(), dir.resolve(filename));
        m.setPhotoUrl("/uploads/members/" + filename);
        return memberDto(memberRepo.save(m));
    }

    @GetMapping("/attendance")
    public List<Map<String, Object>> myAttendance(@AuthenticationPrincipal User user) {
        Member m = requireOwnMember(user);
        return attendanceRepo.findByMemberIdOrderByCheckInTimeDesc(m.getId()).stream().map(a -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", a.getId());
            map.put("attendanceDate", a.getAttendanceDate().toString());
            map.put("checkInTime", a.getCheckInTime().toString());
            map.put("checkOutTime", a.getCheckOutTime() != null ? a.getCheckOutTime().toString() : null);
            map.put("durationMinutes", a.getDurationMinutes());
            map.put("status", a.getStatus().name());
            return map;
        }).toList();
    }

    @GetMapping("/payments")
    public List<Map<String, Object>> myPayments(@AuthenticationPrincipal User user) {
        Member m = requireOwnMember(user);
        return paymentRepo.findByMemberIdOrderByCreatedAtDesc(m.getId()).stream().map(p -> {
            Map<String, Object> map = new LinkedHashMap<>();
            map.put("id", p.getId());
            map.put("receiptNumber", p.getReceiptNumber());
            map.put("planName", p.getPlan() != null ? p.getPlan().getName() : "Membership");
            map.put("amount", p.getAmount());
            map.put("paymentMethod", p.getPaymentMethod().name());
            map.put("paymentStatus", p.getPaymentStatus().name());
            map.put("paidAt", p.getPaidAt() != null ? p.getPaidAt().toString() : null);
            return map;
        }).toList();
    }

    @GetMapping("/workouts")
    public Map<String, Object> myWorkouts(@AuthenticationPrincipal User user) {
        Member m = requireOwnMember(user);
        Map<String, Object> out = new LinkedHashMap<>();
        assignmentRepo.findFirstByMemberIdAndActiveTrueOrderByAssignedAtDesc(m.getId())
                .ifPresent(ta -> out.put("trainer", Map.of(
                        "trainerName", ta.getTrainer().getFullName(),
                        "specialization", ta.getTrainer().getSpecialization(),
                        "trainerPhone", ta.getTrainer().getPhone(),
                        "scheduleSlot", ta.getScheduleSlot()
                )));
        if (m.getAssignedWorkoutPlan() != null) {
            WorkoutPlan wp = m.getAssignedWorkoutPlan();
            out.put("workoutPlan", Map.of(
                    "id", wp.getId(),
                    "title", wp.getTitle(),
                    "goal", wp.getGoal(),
                    "difficulty", wp.getDifficulty().name(),
                    "weeklySchedule", wp.getWeeklySchedule()
            ));
        }
        out.put("exercises", exerciseRepo.findAll());
        out.put("progressLogs", progressRepo.findByMemberIdOrderByRecordedDateAsc(m.getId()));
        return out;
    }

    @GetMapping("/notifications")
    public List<Map<String, Object>> myNotifications(@AuthenticationPrincipal User user) {
        Member m = requireOwnMember(user);
        return notificationRepo.findByMemberIdOrderByCreatedAtDesc(m.getId()).stream()
                .filter(n -> n.getRecipientRole() == NotificationLog.RecipientRole.MEMBER)
                .map(this::notifDto)
                .toList();
    }

    @PutMapping("/notifications/{id}/read")
    public Map<String, Object> markRead(@AuthenticationPrincipal User user, @PathVariable Long id) {
        Member m = requireOwnMember(user);
        NotificationLog n = notificationRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (n.getMember() == null || !n.getMember().getId().equals(m.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Cannot modify another member's notification");
        }
        n.setRead(true);
        notificationRepo.save(n);
        return Map.of("id", n.getId(), "isRead", true);
    }

    private Map<String, Object> memberDto(Member m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("fullName", m.getFullName());
        map.put("phone", m.getPhone());
        map.put("email", m.getEmail());
        map.put("address", m.getAddress());
        map.put("joiningDate", m.getJoiningDate().toString());
        map.put("emergencyContact", m.getEmergencyContact());
        map.put("photoUrl", m.getPhotoUrl());
        return map;
    }

    private Map<String, Object> notifDto(NotificationLog n) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", n.getId());
        map.put("title", n.getTitle());
        map.put("message", n.getMessage());
        map.put("channel", n.getChannel().name());
        map.put("triggerType", n.getTriggerType());
        map.put("isRead", n.isRead());
        map.put("createdAt", n.getCreatedAt().toString());
        return map;
    }
}
