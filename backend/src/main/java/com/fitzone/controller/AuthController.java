package com.fitzone.controller;

import com.fitzone.entity.Member;
import com.fitzone.entity.User;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.UserRepository;
import com.fitzone.security.JwtService;
import com.fitzone.service.AccountValidationService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository userRepo;
    private final MemberRepository memberRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AccountValidationService validationService;

    public AuthController(
            UserRepository userRepo,
            MemberRepository memberRepo,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AccountValidationService validationService) {
        this.userRepo = userRepo;
        this.memberRepo = memberRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.validationService = validationService;
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "").trim();
        String password = body.getOrDefault("password", "");

        User user = userRepo.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return Map.of(
                "token", token,
                "user", toUserMap(user)
        );
    }

    @PostMapping("/register")
    @Transactional
    public Map<String, Object> register(@RequestBody Map<String, String> body) {
        String fullName = body.getOrDefault("fullName", "").trim();
        String email = validationService.normalizeEmail(body.getOrDefault("email", ""));
        String password = body.getOrDefault("password", "");
        String phone = body.getOrDefault("phone", "").trim();

        if (fullName.isBlank() || email.isBlank() || password.length() < 6 || phone.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Full name, valid email, phone, and 6+ char password are required");
        }
        validationService.validateNewMember(email, phone, password);

        User user = new User();
        user.setFullName(fullName);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setRole(User.Role.MEMBER);
        userRepo.save(user);

        Member member = new Member();
        member.setUser(user);
        member.setFullName(fullName);
        member.setEmail(email);
        member.setPhone(phone);
        member.setAddress(body.getOrDefault("address", ""));
        member.setEmergencyContact(body.getOrDefault("emergencyContact", ""));
        member.setJoiningDate(LocalDate.now());
        memberRepo.save(member);

        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole().name());
        return Map.of(
                "token", token,
                "user", toUserMap(user)
        );
    }

    @GetMapping("/me")
    public Map<String, Object> me(@AuthenticationPrincipal User user) {
        if (user == null) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return toUserMap(user);
    }

    private Map<String, Object> toUserMap(User user) {
        return Map.of(
                "id", user.getId(),
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "role", user.getRole().name()
        );
    }
}
