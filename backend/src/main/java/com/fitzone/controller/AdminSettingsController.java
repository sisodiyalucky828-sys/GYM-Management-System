package com.fitzone.controller;

import com.fitzone.entity.GymSettings;
import com.fitzone.entity.User;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.GymSettingsRepository;
import com.fitzone.repository.UserRepository;
import com.fitzone.security.JwtService;
import com.fitzone.service.AccountValidationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/settings")
public class AdminSettingsController {
    private final UserRepository userRepo;
    private final GymSettingsRepository settingsRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccountValidationService validationService;

    public AdminSettingsController(
            UserRepository userRepo,
            GymSettingsRepository settingsRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AccountValidationService validationService) {
        this.userRepo = userRepo;
        this.settingsRepo = settingsRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.validationService = validationService;
    }

    @GetMapping
    public Map<String, Object> getSettings(@AuthenticationPrincipal User admin) {
        GymSettings gs = settingsRepo.findById(1L).orElseGet(GymSettings::new);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("fullName", admin.getFullName());
        out.put("email", admin.getEmail());
        out.put("phone", admin.getPhone() != null ? admin.getPhone() : gs.getClubPhone());
        out.put("clubName", gs.getClubName());
        out.put("clubEmail", gs.getClubEmail());
        out.put("clubPhone", gs.getClubPhone());
        out.put("clubAddress", gs.getClubAddress());
        out.put("clubHours", gs.getClubHours());
        return out;
    }

    @PutMapping
    @Transactional
    public Map<String, Object> updateSettings(
            @AuthenticationPrincipal User admin,
            @RequestBody Map<String, String> body) {

        String fullName = body.getOrDefault("fullName", admin.getFullName()).trim();
        String newEmail = validationService.normalizeEmail(body.getOrDefault("email", admin.getEmail()));
        String phone = body.getOrDefault("phone", "").trim();

        if (fullName.isBlank() || newEmail.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Admin name and email/Gmail are required");
        }
        validationService.validateAdminEmailUnique(admin, newEmail);

        String currentPass = body.getOrDefault("currentPassword", "");
        String newPass = body.getOrDefault("newPassword", "");
        if (!newPass.isBlank()) {
            if (newPass.length() < 6) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "New password must be at least 6 characters");
            }
            if (!passwordEncoder.matches(currentPass, admin.getPasswordHash())) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
            }
            admin.setPasswordHash(passwordEncoder.encode(newPass));
        }

        admin.setFullName(fullName);
        admin.setEmail(newEmail);
        if (!phone.isBlank()) {
            admin.setPhone(phone);
        }
        userRepo.save(admin);

        GymSettings gs = settingsRepo.findById(1L).orElseGet(GymSettings::new);
        gs.setId(1L);
        if (body.get("clubName") != null && !body.get("clubName").isBlank()) {
            gs.setClubName(body.get("clubName").trim());
        }
        if (body.get("clubEmail") != null && !body.get("clubEmail").isBlank()) {
            gs.setClubEmail(body.get("clubEmail").trim());
        }
        if (body.get("clubPhone") != null && !body.get("clubPhone").isBlank()) {
            gs.setClubPhone(body.get("clubPhone").trim());
        }
        if (body.get("clubAddress") != null && !body.get("clubAddress").isBlank()) {
            gs.setClubAddress(body.get("clubAddress").trim());
        }
        if (body.get("clubHours") != null && !body.get("clubHours").isBlank()) {
            gs.setClubHours(body.get("clubHours").trim());
        }
        settingsRepo.save(gs);

        String refreshedToken = jwtService.generateToken(admin.getId(), admin.getEmail(), admin.getRole().name());

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("token", refreshedToken);
        out.put("user", Map.of(
                "id", admin.getId(),
                "fullName", admin.getFullName(),
                "email", admin.getEmail(),
                "role", admin.getRole().name()
        ));
        out.put("settings", Map.of(
                "fullName", admin.getFullName(),
                "email", admin.getEmail(),
                "phone", admin.getPhone() != null ? admin.getPhone() : gs.getClubPhone(),
                "clubName", gs.getClubName(),
                "clubEmail", gs.getClubEmail(),
                "clubPhone", gs.getClubPhone(),
                "clubAddress", gs.getClubAddress(),
                "clubHours", gs.getClubHours()
        ));
        return out;
    }
}
