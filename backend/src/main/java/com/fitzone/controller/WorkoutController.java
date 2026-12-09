package com.fitzone.controller;

import com.fitzone.entity.*;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@RestController
public class WorkoutController {
    private final WorkoutPlanRepository planRepo;
    private final ExerciseRepository exerciseRepo;
    private final MemberRepository memberRepo;
    private final FitnessProgressRepository progressRepo;

    public WorkoutController(
            WorkoutPlanRepository planRepo,
            ExerciseRepository exerciseRepo,
            MemberRepository memberRepo,
            FitnessProgressRepository progressRepo) {
        this.planRepo = planRepo;
        this.exerciseRepo = exerciseRepo;
        this.memberRepo = memberRepo;
        this.progressRepo = progressRepo;
    }

    @GetMapping("/api/workouts/plans")
    public List<WorkoutPlan> plans() {
        return planRepo.findAll();
    }

    @PostMapping("/api/admin/workouts/plans")
    public WorkoutPlan createPlan(@RequestBody Map<String, Object> body) {
        WorkoutPlan wp = new WorkoutPlan();
        wp.setTitle(String.valueOf(body.get("title")).trim());
        wp.setGoal(String.valueOf(body.getOrDefault("goal", "Strength")).trim());
        wp.setDifficulty(WorkoutPlan.Difficulty.valueOf(String.valueOf(body.getOrDefault("difficulty", "INTERMEDIATE")).toUpperCase()));
        wp.setWeeklySchedule(String.valueOf(body.get("weeklySchedule")));
        return planRepo.save(wp);
    }

    @GetMapping("/api/workouts/exercises")
    public List<Exercise> exercises() {
        return exerciseRepo.findAll();
    }

    @PostMapping("/api/admin/workouts/exercises")
    public Exercise createExercise(@RequestBody Map<String, Object> body) {
        Exercise ex = new Exercise();
        ex.setName(String.valueOf(body.get("name")).trim());
        ex.setCategory(String.valueOf(body.get("category")).trim());
        ex.setSetsReps(String.valueOf(body.getOrDefault("setsReps", "3 x 10")));
        ex.setEquipment(String.valueOf(body.getOrDefault("equipment", "Barbell")));
        return exerciseRepo.save(ex);
    }

    @PostMapping("/api/admin/workouts/assign")
    public Map<String, Object> assignPlan(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Long planId = Long.valueOf(String.valueOf(body.get("workoutPlanId")));
        Member m = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        WorkoutPlan wp = planRepo.findById(planId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Workout plan not found"));
        m.setAssignedWorkoutPlan(wp);
        memberRepo.save(m);
        return Map.of("memberId", m.getId(), "workoutPlanTitle", wp.getTitle());
    }

    @GetMapping("/api/admin/workouts/progress/{memberId}")
    public List<FitnessProgress> progressByMember(@PathVariable Long memberId) {
        return progressRepo.findByMemberIdOrderByRecordedDateAsc(memberId);
    }

    @PostMapping("/api/workouts/progress")
    public FitnessProgress logProgress(@AuthenticationPrincipal User user, @RequestBody Map<String, Object> body) {
        Member member;
        if (user.getRole() == User.Role.ADMIN && body.get("memberId") != null) {
            Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
            member = memberRepo.findById(memberId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        } else {
            member = memberRepo.findByUserId(user.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Member account required"));
        }

        FitnessProgress fp = new FitnessProgress();
        fp.setMember(member);
        fp.setRecordedDate(LocalDate.now());
        fp.setWeightKg(new BigDecimal(String.valueOf(body.get("weightKg"))));
        if (body.get("bodyFatPct") != null) fp.setBodyFatPct(new BigDecimal(String.valueOf(body.get("bodyFatPct"))));
        if (body.get("squatPrKg") != null) fp.setSquatPrKg(new BigDecimal(String.valueOf(body.get("squatPrKg"))));
        if (body.get("benchPrKg") != null) fp.setBenchPrKg(new BigDecimal(String.valueOf(body.get("benchPrKg"))));
        if (body.get("notes") != null) fp.setNotes(String.valueOf(body.get("notes")));
        return progressRepo.save(fp);
    }
}
