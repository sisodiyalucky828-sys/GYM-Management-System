package com.fitzone.controller;

import com.fitzone.entity.Member;
import com.fitzone.entity.Membership;
import com.fitzone.entity.Payment;
import com.fitzone.entity.User;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.*;
import com.fitzone.service.AccountValidationService;
import com.fitzone.service.MembershipService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/admin/members")
public class AdminMemberController {
    private final MemberRepository memberRepo;
    private final UserRepository userRepo;
    private final MembershipRepository membershipRepo;
    private final TrainerAssignmentRepository assignmentRepo;
    private final MembershipService membershipService;
    private final PasswordEncoder passwordEncoder;
    private final AccountValidationService validationService;

    @Value("${fitzone.uploads-dir:uploads}")
    private String uploadsDir;

    public AdminMemberController(
            MemberRepository memberRepo,
            UserRepository userRepo,
            MembershipRepository membershipRepo,
            TrainerAssignmentRepository assignmentRepo,
            MembershipService membershipService,
            PasswordEncoder passwordEncoder,
            AccountValidationService validationService) {
        this.memberRepo = memberRepo;
        this.userRepo = userRepo;
        this.membershipRepo = membershipRepo;
        this.assignmentRepo = assignmentRepo;
        this.membershipService = membershipService;
        this.passwordEncoder = passwordEncoder;
        this.validationService = validationService;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status) {
        membershipService.refreshAllStatuses();
        List<Member> members = (search != null && !search.isBlank())
                ? memberRepo.searchByNameOrPhone(search.trim())
                : memberRepo.findAll();

        List<Map<String, Object>> out = new ArrayList<>();
        for (Member m : members) {
            Map<String, Object> dto = toMemberSummary(m);
            if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
                if (!status.equalsIgnoreCase(String.valueOf(dto.get("membershipStatus")))) continue;
            }
            out.add(dto);
        }
        return out;
    }

    @GetMapping("/{id}")
    public Map<String, Object> getById(@PathVariable Long id) {
        Member m = memberRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        Map<String, Object> dto = toMemberSummary(m);
        List<Map<String, Object>> history = membershipRepo.findByMemberIdOrderByStartDateDesc(id)
                .stream()
                .map(ms -> Map.<String, Object>of(
                        "id", ms.getId(),
                        "planName", ms.getPlan().getName(),
                        "startDate", ms.getStartDate().toString(),
                        "endDate", ms.getEndDate().toString(),
                        "status", ms.getStatus().name(),
                        "paymentStatus", ms.getPaymentStatus().name()))
                .toList();
        dto.put("membershipHistory", history);
        assignmentRepo.findFirstByMemberIdAndActiveTrueOrderByAssignedAtDesc(id)
                .ifPresent(a -> dto.put("assignedTrainerName", a.getTrainer().getFullName()));
        return dto;
    }

    @PostMapping
    @Transactional
    public Map<String, Object> create(@RequestBody Map<String, Object> body) {
        String fullName = String.valueOf(body.getOrDefault("fullName", "")).trim();
        String phone = String.valueOf(body.getOrDefault("phone", "")).trim();
        String email = validationService.normalizeEmail(String.valueOf(body.getOrDefault("email", "")));

        if (fullName.isBlank() || phone.isBlank() || email.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name, phone, and email are required");
        }

        String rawPassword = body.get("password") != null && !String.valueOf(body.get("password")).isBlank()
                ? String.valueOf(body.get("password"))
                : "Member@123";

        validationService.validateNewMember(email, phone, rawPassword);

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(User.Role.MEMBER);
        userRepo.save(user);

        Member m = new Member();
        m.setUser(user);
        m.setFullName(fullName);
        m.setPhone(phone);
        m.setEmail(email);
        m.setAddress(body.get("address") != null ? String.valueOf(body.get("address")) : "");
        m.setEmergencyContact(body.get("emergencyContact") != null ? String.valueOf(body.get("emergencyContact")) : "");
        m.setJoiningDate(body.get("joiningDate") != null && !String.valueOf(body.get("joiningDate")).isBlank()
                ? LocalDate.parse(String.valueOf(body.get("joiningDate")))
                : LocalDate.now());
        Member saved = memberRepo.save(m);

        if (body.get("planId") != null) {
            Long planId = Long.valueOf(String.valueOf(body.get("planId")));
            LocalDate start = body.get("membershipStartDate") != null && !String.valueOf(body.get("membershipStartDate")).isBlank()
                    ? LocalDate.parse(String.valueOf(body.get("membershipStartDate")))
                    : LocalDate.now();
            LocalDate end = body.get("membershipExpiryDate") != null && !String.valueOf(body.get("membershipExpiryDate")).isBlank()
                    ? LocalDate.parse(String.valueOf(body.get("membershipExpiryDate")))
                    : null;
            boolean paid = !"PENDING".equalsIgnoreCase(String.valueOf(body.getOrDefault("paymentStatus", "PAID")));
            membershipService.activateOrRenew(saved.getId(), planId, start, end, Payment.Method.CASH, paid);
        }
        return toMemberSummary(saved);
    }

    @PutMapping("/{id}")
    @Transactional
    public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Member m = memberRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        if (body.get("fullName") != null) m.setFullName(String.valueOf(body.get("fullName")).trim());
        if (body.get("phone") != null) {
            String newPhone = String.valueOf(body.get("phone")).trim();
            validationService.validateUniquePhone(newPhone, m.getId());
            m.setPhone(newPhone);
        }
        if (body.get("email") != null) {
            String newEmail = validationService.normalizeEmail(String.valueOf(body.get("email")));
            Long userId = m.getUser() != null ? m.getUser().getId() : null;
            validationService.validateMemberEmailUniqueAndNotAdmin(newEmail, userId, m.getId());
            m.setEmail(newEmail);
        }
        if (body.get("address") != null) m.setAddress(String.valueOf(body.get("address")));
        if (body.get("emergencyContact") != null) m.setEmergencyContact(String.valueOf(body.get("emergencyContact")));
        if (body.get("joiningDate") != null && !String.valueOf(body.get("joiningDate")).isBlank()) {
            m.setJoiningDate(LocalDate.parse(String.valueOf(body.get("joiningDate"))));
        }
        if (m.getUser() != null) {
            m.getUser().setFullName(m.getFullName());
            m.getUser().setEmail(m.getEmail());
            userRepo.save(m.getUser());
        }
        return toMemberSummary(memberRepo.save(m));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public void delete(@PathVariable Long id) {
        Member m = memberRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        User u = m.getUser();
        memberRepo.delete(m);
        if (u != null) userRepo.delete(u);
    }

    @PostMapping("/{id}/photo")
    public Map<String, Object> uploadPhoto(@PathVariable Long id, @RequestParam("photo") MultipartFile file) throws IOException {
        Member m = memberRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        String ext = Optional.ofNullable(file.getOriginalFilename())
                .filter(f -> f.contains("."))
                .map(f -> f.substring(f.lastIndexOf(".")))
                .orElse(".jpg");
        Path dir = Path.of(uploadsDir, "members").toAbsolutePath().normalize();
        Files.createDirectories(dir);
        String filename = "member-" + id + "-" + System.currentTimeMillis() + ext;
        Files.copy(file.getInputStream(), dir.resolve(filename));
        m.setPhotoUrl("/uploads/members/" + filename);
        return toMemberSummary(memberRepo.save(m));
    }

    private Map<String, Object> toMemberSummary(Member m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("fullName", m.getFullName());
        map.put("phone", m.getPhone());
        map.put("email", m.getEmail());
        map.put("address", m.getAddress());
        map.put("joiningDate", m.getJoiningDate().toString());
        map.put("emergencyContact", m.getEmergencyContact());
        map.put("photoUrl", m.getPhotoUrl());

        Membership latest = membershipRepo.findFirstByMemberIdOrderByEndDateDesc(m.getId()).orElse(null);
        if (latest != null) {
            map.put("currentPlanId", latest.getPlan().getId());
            map.put("currentPlanName", latest.getPlan().getName());
            map.put("membershipStartDate", latest.getStartDate().toString());
            map.put("membershipExpiryDate", latest.getEndDate().toString());
            map.put("membershipStatus", latest.getStatus().name());
            map.put("paymentStatus", latest.getPaymentStatus().name());
        } else {
            map.put("membershipStatus", "EXPIRED");
            map.put("paymentStatus", "PENDING");
        }
        return map;
    }
}
