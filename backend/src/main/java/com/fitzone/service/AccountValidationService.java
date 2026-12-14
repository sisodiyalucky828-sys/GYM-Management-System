package com.fitzone.service;

import com.fitzone.entity.Member;
import com.fitzone.entity.User;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;

/**
 * Enforces globally unique account emails/phones and blocks members from reusing Admin credentials.
 */
@Service
public class AccountValidationService {
    private final UserRepository userRepo;
    private final MemberRepository memberRepo;
    private final PasswordEncoder passwordEncoder;

    @Value("${fitzone.admin.email:sisodiyalucky828@gmail.com}")
    private String configuredAdminEmail;

    @Value("${fitzone.admin.password:lucky8839}")
    private String configuredAdminPassword;

    public AccountValidationService(
            UserRepository userRepo,
            MemberRepository memberRepo,
            PasswordEncoder passwordEncoder) {
        this.userRepo = userRepo;
        this.memberRepo = memberRepo;
        this.passwordEncoder = passwordEncoder;
    }

    public String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    public void validateNewMember(String email, String phone, String rawPassword) {
        validateMemberEmailUniqueAndNotAdmin(email, null, null);
        validateUniquePhone(phone, null);
        validateMemberPasswordNotAdmin(rawPassword);
    }

    public void validateMemberEmailUniqueAndNotAdmin(String email, Long ignoreUserId, Long ignoreMemberId) {
        String normalized = normalizeEmail(email);
        if (normalized.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "A valid email address is required");
        }
        if (normalized.equalsIgnoreCase(configuredAdminEmail.trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "Admin Gmail/email cannot be used for a member account");
        }

        userRepo.findByEmailIgnoreCase(normalized).ifPresent(existing -> {
            if (ignoreUserId == null || !existing.getId().equals(ignoreUserId)) {
                if (existing.getRole() == User.Role.ADMIN) {
                    throw new ApiException(HttpStatus.CONFLICT, "Admin Gmail/email cannot be used for a member account");
                }
                throw new ApiException(HttpStatus.CONFLICT, "This email is already registered. Each email can only be used once");
            }
        });

        memberRepo.findByEmailIgnoreCase(normalized).ifPresent(existing -> {
            if (ignoreMemberId == null || !existing.getId().equals(ignoreMemberId)) {
                throw new ApiException(HttpStatus.CONFLICT, "This email is already registered. Each email can only be used once");
            }
        });
    }

    public void validateAdminEmailUnique(User admin, String email) {
        String normalized = normalizeEmail(email);
        if (normalized.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Admin name and email/Gmail are required");
        }
        userRepo.findByEmailIgnoreCase(normalized).ifPresent(existing -> {
            if (!existing.getId().equals(admin.getId())) {
                throw new ApiException(HttpStatus.CONFLICT, "That email/Gmail is already used by another account");
            }
        });
        memberRepo.findByEmailIgnoreCase(normalized).ifPresent(existing -> {
            if (existing.getUser() == null || !existing.getUser().getId().equals(admin.getId())) {
                throw new ApiException(HttpStatus.CONFLICT, "That email/Gmail is already used by a member account");
            }
        });
    }

    public void validateMemberPasswordNotAdmin(String rawPassword) {
        if (rawPassword == null || rawPassword.isBlank()) {
            return;
        }
        if (rawPassword.equals(configuredAdminPassword)) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot use the Admin password for a member account. Please choose a different password."
            );
        }
        boolean matchesExistingAdmin = userRepo.findByRole(User.Role.ADMIN).stream()
                .anyMatch(admin -> admin.getPasswordHash() != null
                        && passwordEncoder.matches(rawPassword, admin.getPasswordHash()));
        if (matchesExistingAdmin) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST,
                    "You cannot use the Admin password for a member account. Please choose a different password."
            );
        }
    }

    public void validateUniquePhone(String phone, Long ignoreMemberId) {
        if (phone == null || phone.isBlank()) {
            return;
        }
        String cleanPhone = phone.trim();
        memberRepo.findByPhone(cleanPhone).ifPresent(existing -> {
            if (ignoreMemberId == null || !existing.getId().equals(ignoreMemberId)) {
                throw new ApiException(HttpStatus.CONFLICT, "A member with this phone number already exists");
            }
        });
    }
}
