package com.fitzone.controller;

import com.fitzone.entity.Member;
import com.fitzone.entity.Trainer;
import com.fitzone.entity.TrainerAssignment;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.TrainerAssignmentRepository;
import com.fitzone.repository.TrainerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
public class TrainerController {
    private final TrainerRepository trainerRepo;
    private final MemberRepository memberRepo;
    private final TrainerAssignmentRepository assignmentRepo;

    public TrainerController(
            TrainerRepository trainerRepo,
            MemberRepository memberRepo,
            TrainerAssignmentRepository assignmentRepo) {
        this.trainerRepo = trainerRepo;
        this.memberRepo = memberRepo;
        this.assignmentRepo = assignmentRepo;
    }

    @GetMapping("/api/trainers")
    public List<Trainer> list() {
        return trainerRepo.findAll();
    }

    @PostMapping("/api/admin/trainers")
    public Trainer create(@RequestBody Map<String, Object> body) {
        Trainer t = new Trainer();
        applyTrainerFields(t, body);
        return trainerRepo.save(t);
    }

    @PutMapping("/api/admin/trainers/{id}")
    public Trainer update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Trainer t = trainerRepo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Trainer not found"));
        applyTrainerFields(t, body);
        return trainerRepo.save(t);
    }

    @DeleteMapping("/api/admin/trainers/{id}")
    public void delete(@PathVariable Long id) {
        trainerRepo.deleteById(id);
    }

    @GetMapping("/api/admin/trainers/assignments")
    public List<Map<String, Object>> assignments() {
        return assignmentRepo.findByActiveTrueOrderByAssignedAtDesc().stream()
                .map(a -> Map.<String, Object>of(
                        "id", a.getId(),
                        "memberId", a.getMember().getId(),
                        "memberName", a.getMember().getFullName(),
                        "trainerId", a.getTrainer().getId(),
                        "trainerName", a.getTrainer().getFullName(),
                        "scheduleSlot", a.getScheduleSlot(),
                        "notes", a.getNotes() != null ? a.getNotes() : ""))
                .toList();
    }

    @PostMapping("/api/admin/trainers/assign")
    public Map<String, Object> assign(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Long trainerId = Long.valueOf(String.valueOf(body.get("trainerId")));
        Member m = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        Trainer t = trainerRepo.findById(trainerId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Trainer not found"));

        for (TrainerAssignment old : assignmentRepo.findByMemberIdAndActiveTrue(memberId)) {
            old.setActive(false);
            assignmentRepo.save(old);
        }

        TrainerAssignment ta = new TrainerAssignment();
        ta.setMember(m);
        ta.setTrainer(t);
        ta.setScheduleSlot(String.valueOf(body.getOrDefault("scheduleSlot", "Mon/Wed/Fri 7:00 AM")));
        ta.setNotes(body.get("notes") != null ? String.valueOf(body.get("notes")) : "");
        TrainerAssignment saved = assignmentRepo.save(ta);
        return Map.of("id", saved.getId(), "memberName", m.getFullName(), "trainerName", t.getFullName());
    }

    private void applyTrainerFields(Trainer t, Map<String, Object> body) {
        if (body.get("fullName") != null) t.setFullName(String.valueOf(body.get("fullName")).trim());
        if (body.get("phone") != null) t.setPhone(String.valueOf(body.get("phone")).trim());
        if (body.get("email") != null) t.setEmail(String.valueOf(body.get("email")).trim());
        if (body.get("specialization") != null) t.setSpecialization(String.valueOf(body.get("specialization")).trim());
        if (body.get("experienceYears") != null) t.setExperienceYears(Integer.parseInt(String.valueOf(body.get("experienceYears"))));
        if (body.get("scheduleSummary") != null) t.setScheduleSummary(String.valueOf(body.get("scheduleSummary")));
        if (body.get("availabilityStatus") != null) {
            t.setAvailabilityStatus(Trainer.AvailabilityStatus.valueOf(String.valueOf(body.get("availabilityStatus")).toUpperCase()));
        }
    }
}
