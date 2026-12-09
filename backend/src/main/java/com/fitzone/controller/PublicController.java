package com.fitzone.controller;

import com.fitzone.entity.ContactInquiry;
import com.fitzone.entity.GymSettings;
import com.fitzone.repository.ContactInquiryRepository;
import com.fitzone.repository.GymSettingsRepository;
import com.fitzone.repository.MembershipPlanRepository;
import com.fitzone.repository.TrainerRepository;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final MembershipPlanRepository planRepo;
    private final TrainerRepository trainerRepo;
    private final ContactInquiryRepository inquiryRepo;
    private final GymSettingsRepository settingsRepo;

    public PublicController(
            MembershipPlanRepository planRepo,
            TrainerRepository trainerRepo,
            ContactInquiryRepository inquiryRepo,
            GymSettingsRepository settingsRepo) {
        this.planRepo = planRepo;
        this.trainerRepo = trainerRepo;
        this.inquiryRepo = inquiryRepo;
        this.settingsRepo = settingsRepo;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        GymSettings gs = settingsRepo.findById(1L).orElseGet(GymSettings::new);
        return Map.of(
                "plans", planRepo.findByActiveTrueOrderByDurationMonthsAsc(),
                "trainers", trainerRepo.findAll(),
                "contact", Map.of(
                        "clubName", gs.getClubName(),
                        "clubEmail", gs.getClubEmail(),
                        "clubPhone", gs.getClubPhone(),
                        "clubAddress", gs.getClubAddress(),
                        "clubHours", gs.getClubHours()
                )
        );
    }

    @PostMapping("/inquiry")
    public ContactInquiry submitInquiry(@RequestBody Map<String, String> body) {
        ContactInquiry inq = new ContactInquiry();
        inq.setName(body.getOrDefault("name", "").trim());
        inq.setEmail(body.getOrDefault("email", "").trim());
        inq.setPhone(body.getOrDefault("phone", "").trim());
        inq.setMessage(body.getOrDefault("message", "").trim());
        return inquiryRepo.save(inq);
    }
}
