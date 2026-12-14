package com.fitzone.config;

import com.fitzone.entity.*;
import com.fitzone.repository.*;
import com.fitzone.service.NotificationService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final MemberRepository memberRepo;
    private final TrainerRepository trainerRepo;
    private final MembershipPlanRepository planRepo;
    private final MembershipRepository membershipRepo;
    private final AttendanceRepository attendanceRepo;
    private final PaymentRepository paymentRepo;
    private final WorkoutPlanRepository workoutPlanRepo;
    private final ExerciseRepository exerciseRepo;
    private final TrainerAssignmentRepository assignmentRepo;
    private final FitnessProgressRepository progressRepo;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final GymSettingsRepository settingsRepo;

    @Value("${fitzone.seed.demo-data:true}")
    private boolean seedDemoData;

    @Value("${fitzone.admin.name:Lucky Parmar}")
    private String adminName;

    @Value("${fitzone.admin.email:sisodiyalucky828@gmail.com}")
    private String adminEmail;

    @Value("${fitzone.admin.phone:+91 88397 15938}")
    private String adminPhone;

    @Value("${fitzone.admin.password:lucky8839}")
    private String adminPassword;

    @Value("${fitzone.owner.email:sisodiyalucky828@gmail.com}")
    private String ownerEmail;

    @Value("${fitzone.owner.phone:+91 88397 15938}")
    private String ownerPhone;

    public DataSeeder(
            UserRepository userRepo,
            MemberRepository memberRepo,
            TrainerRepository trainerRepo,
            MembershipPlanRepository planRepo,
            MembershipRepository membershipRepo,
            AttendanceRepository attendanceRepo,
            PaymentRepository paymentRepo,
            WorkoutPlanRepository workoutPlanRepo,
            ExerciseRepository exerciseRepo,
            TrainerAssignmentRepository assignmentRepo,
            FitnessProgressRepository progressRepo,
            PasswordEncoder passwordEncoder,
            NotificationService notificationService,
            GymSettingsRepository settingsRepo) {
        this.userRepo = userRepo;
        this.memberRepo = memberRepo;
        this.trainerRepo = trainerRepo;
        this.planRepo = planRepo;
        this.membershipRepo = membershipRepo;
        this.attendanceRepo = attendanceRepo;
        this.paymentRepo = paymentRepo;
        this.workoutPlanRepo = workoutPlanRepo;
        this.exerciseRepo = exerciseRepo;
        this.assignmentRepo = assignmentRepo;
        this.progressRepo = progressRepo;
        this.passwordEncoder = passwordEncoder;
        this.notificationService = notificationService;
        this.settingsRepo = settingsRepo;
    }

    @Override
    @Transactional
    public void run(String... args) {
        GymSettings gs = settingsRepo.findById(1L).orElseGet(() -> {
            GymSettings created = new GymSettings();
            created.setId(1L);
            return created;
        });
        if ("support@fitzone.fit".equalsIgnoreCase(gs.getClubEmail())) {
            gs.setClubEmail(ownerEmail);
        }
        if ("+91 98765 43210".equals(gs.getClubPhone())) {
            gs.setClubPhone(ownerPhone);
        }
        settingsRepo.save(gs);

        ensureAdminUser(adminName, adminEmail, adminPhone, adminPassword);

        MembershipPlan p1 = planRepo.findByNameIgnoreCase("1 Month")
                .orElseGet(() -> createPlan("1 Month", 1, "2499.00", "Flexible monthly access with full floor and InBody scan.", false));
        MembershipPlan p3 = planRepo.findByNameIgnoreCase("3 Months")
                .orElseGet(() -> createPlan("3 Months", 3, "6499.00", "90 days of structured programming and group HIIT classes.", false));
        MembershipPlan p6 = planRepo.findByNameIgnoreCase("6 Months")
                .orElseGet(() -> createPlan("6 Months", 6, "11499.00", "Most popular transformation tier with bi-weekly assessments.", true));
        MembershipPlan p12 = planRepo.findByNameIgnoreCase("12 Months")
                .orElseGet(() -> createPlan("12 Months", 12, "19999.00", "Annual all-access VIP pass + infrared recovery sauna.", false));
        planRepo.findByNameIgnoreCase("Custom Membership")
                .orElseGet(() -> createPlan("Custom Membership", 0, "3999.00", "Custom corporate, seasonal, or contest-prep duration.", false));

        if (!seedDemoData || memberRepo.count() > 0) {
            return;
        }

        Trainer t1 = createTrainer("Vikram Rathore", "+91 98201 11223", "vikram.coach@fitzone.fit", "Strength & Powerlifting (CSCS)", 9, "Mon–Sat • 6 AM – 2 PM");
        Trainer t2 = createTrainer("Meera Krishnan", "+91 98201 44556", "meera.coach@fitzone.fit", "HIIT & Boxing Conditioning", 7, "Mon–Sat • 4 PM – 9 PM");
        Trainer t3 = createTrainer("Kabir Malhotra", "+91 98201 77889", "kabir.coach@fitzone.fit", "Body Recomposition & Mobility", 8, "Tue–Sun • 7 AM – 4 PM");

        WorkoutPlan wp1 = createWorkout("Lean Strength 4-Day Split", "Muscle & Strength", WorkoutPlan.Difficulty.INTERMEDIATE,
                "Mon: Upper Push | Tue: Lower Squat | Thu: Upper Pull | Sat: Posterior & Conditioning", t1);
        WorkoutPlan wp2 = createWorkout("Metabolic Shred 5-Day", "Fat Loss & Endurance", WorkoutPlan.Difficulty.INTERMEDIATE,
                "Mon: HIIT Turf | Tue: Full Body Kettlebell | Wed: Boxing Bag | Fri: Circuit | Sat: Mobility", t2);
        WorkoutPlan wp3 = createWorkout("Foundation Barbell 3-Day", "Beginner Strength", WorkoutPlan.Difficulty.BEGINNER,
                "Mon: Squat & Press | Wed: Hinge & Row | Fri: Core & Carry", t3);

        seedExercises();

        Member m1 = createMemberWithUser("Aarav Sharma", "+91 98765 11101", "aarav@fitzone.fit",
                "Indiranagar, Bengaluru", LocalDate.now().minusMonths(4), "+91 98765 99901", wp1, "Member@123");
        Member m2 = createMemberWithUser("Diya Patel", "+91 98765 22202", "diya@fitzone.fit",
                "Koramangala, Bengaluru", LocalDate.now().minusMonths(3), "+91 98765 99902", wp2, "Member@123");
        Member m3 = createMemberWithUser("Rohan Verma", "+91 98765 33303", "rohan@fitzone.fit",
                "HSR Layout, Bengaluru", LocalDate.now().minusMonths(2), "+91 98765 99903", wp3, "Member@123");
        Member m4 = createMemberWithUser("Sneha Kapoor", "+91 98765 44404", "sneha@fitzone.fit",
                "MG Road, Bengaluru", LocalDate.now().minusMonths(6), "+91 98765 99904", wp1, "Member@123");

        Membership ms1 = createMembership(m1, p6, LocalDate.now().minusMonths(2), LocalDate.now().plusMonths(4), Membership.Status.ACTIVE, Membership.PaymentStatus.PAID);
        Membership ms2 = createMembership(m2, p3, LocalDate.now().minusDays(83), LocalDate.now().plusDays(7), Membership.Status.EXPIRING_SOON, Membership.PaymentStatus.PAID);
        Membership ms3 = createMembership(m3, p1, LocalDate.now().minusDays(27), LocalDate.now().plusDays(3), Membership.Status.EXPIRING_SOON, Membership.PaymentStatus.PENDING);
        Membership ms4 = createMembership(m4, p12, LocalDate.now().minusMonths(12), LocalDate.now().minusDays(2), Membership.Status.EXPIRED, Membership.PaymentStatus.PAID);

        assignTrainer(m1, t1, "Mon / Wed / Fri • 7:00 AM", "Focus on squat depth & upper hypertrophy");
        assignTrainer(m2, t2, "Tue / Thu / Sat • 6:00 PM", "HIIT + heavy bag rounds");
        assignTrainer(m3, t3, "Mon / Thu • 8:00 AM", "Mobility & beginner barbell fundamentals");

        seedAttendance(m1, LocalDate.now(), LocalDateTime.now().minusHours(1), null, Attendance.Status.CHECKED_IN);
        seedAttendance(m2, LocalDate.now(), LocalDateTime.now().minusMinutes(35), null, Attendance.Status.CHECKED_IN);
        seedAttendance(m3, LocalDate.now(), LocalDateTime.now().minusHours(4), LocalDateTime.now().minusHours(3), Attendance.Status.CHECKED_OUT);
        seedAttendance(m1, LocalDate.now().minusDays(1), LocalDateTime.now().minusDays(1).withHour(7), LocalDateTime.now().minusDays(1).withHour(8).withMinute(10), Attendance.Status.CHECKED_OUT);
        seedAttendance(m1, LocalDate.now().minusDays(3), LocalDateTime.now().minusDays(3).withHour(7), LocalDateTime.now().minusDays(3).withHour(8).withMinute(5), Attendance.Status.CHECKED_OUT);

        seedPayment("FZ-2026-1001", m1, ms1, p6, "11499.00", Payment.Method.ONLINE, Payment.Status.PAID, true, LocalDateTime.now().minusDays(25));
        seedPayment("FZ-2026-1002", m2, ms2, p3, "6499.00", Payment.Method.UPI, Payment.Status.PAID, false, LocalDateTime.now().minusDays(12));
        seedPayment("FZ-2026-1003", m3, ms3, p1, "2499.00", Payment.Method.CASH, Payment.Status.PENDING, false, null);
        seedPayment("FZ-2026-1004", m4, ms4, p12, "19999.00", Payment.Method.CASH, Payment.Status.PAID, false, LocalDateTime.now().minusDays(45));

        seedProgress(m1, LocalDate.now().minusWeeks(6), "82.4", "21.0", "100.0", "72.5", "Baseline assessment");
        seedProgress(m1, LocalDate.now().minusWeeks(3), "80.8", "19.2", "112.5", "77.5", "Strength climbing steadily");
        seedProgress(m1, LocalDate.now(), "79.1", "17.8", "122.5", "82.5", "Hit new 5RM squat PR");

        notificationService.runExpirySweep();
    }

    private void ensureAdminUser(String fullName, String email, String phone, String rawPassword) {
        String normalizedEmail = email.trim().toLowerCase();
        User admin = userRepo.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (admin != null && admin.getRole() != User.Role.ADMIN) {
            // If the configured admin email was accidentally registered as a Member earlier,
            // unlink that Member record and promote/keep the account strictly as Admin.
            memberRepo.findByUserId(admin.getId()).ifPresent(m -> {
                m.setUser(null);
                m.setEmail("archived+" + m.getId() + "@fitzone.local");
                memberRepo.save(m);
            });
        }

        if (admin == null && !"owner@fitzone.fit".equalsIgnoreCase(normalizedEmail)) {
            admin = userRepo.findByEmailIgnoreCase("owner@fitzone.fit")
                    .filter(u -> u.getRole() == User.Role.ADMIN)
                    .orElse(null);
        }
        if (admin == null) {
            admin = userRepo.findByRole(User.Role.ADMIN).stream().findFirst().orElseGet(User::new);
        }

        final Long adminId = admin.getId();
        memberRepo.findByEmailIgnoreCase(normalizedEmail).ifPresent(m -> {
            if (m.getUser() == null || !m.getUser().getId().equals(adminId)) {
                m.setEmail("archived+" + m.getId() + "@fitzone.local");
                memberRepo.save(m);
            }
        });

        admin.setFullName(fullName);
        admin.setEmail(normalizedEmail);
        admin.setPhone(phone);
        admin.setRole(User.Role.ADMIN);
        if (admin.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, admin.getPasswordHash())) {
            admin.setPasswordHash(passwordEncoder.encode(rawPassword));
        }
        User saved = userRepo.save(admin);

        if (!"owner@fitzone.fit".equalsIgnoreCase(normalizedEmail)) {
            userRepo.findByEmailIgnoreCase("owner@fitzone.fit")
                    .filter(u -> u.getRole() == User.Role.ADMIN && !u.getId().equals(saved.getId()))
                    .ifPresent(userRepo::delete);
        }
    }

    private MembershipPlan createPlan(String name, int months, String price, String desc, boolean popular) {
        MembershipPlan p = new MembershipPlan();
        p.setName(name);
        p.setDurationMonths(months);
        p.setPrice(new BigDecimal(price));
        p.setDescription(desc);
        p.setPopular(popular);
        p.setActive(true);
        return planRepo.save(p);
    }

    private Trainer createTrainer(String name, String phone, String email, String spec, int exp, String sched) {
        Trainer t = new Trainer();
        t.setFullName(name);
        t.setPhone(phone);
        t.setEmail(email);
        t.setSpecialization(spec);
        t.setExperienceYears(exp);
        t.setScheduleSummary(sched);
        return trainerRepo.save(t);
    }

    private WorkoutPlan createWorkout(String title, String goal, WorkoutPlan.Difficulty diff, String sched, Trainer trainer) {
        WorkoutPlan wp = new WorkoutPlan();
        wp.setTitle(title);
        wp.setGoal(goal);
        wp.setDifficulty(diff);
        wp.setWeeklySchedule(sched);
        wp.setTrainer(trainer);
        return workoutPlanRepo.save(wp);
    }

    private void seedExercises() {
        List<String[]> items = List.of(
                new String[]{"Barbell Back Squat", "Legs", "4 x 6-8", "Barbell & Squat Rack"},
                new String[]{"Incline Dumbbell Press", "Chest", "4 x 8-10", "Dumbbells"},
                new String[]{"Weighted Pull-Ups", "Back", "4 x 8", "Pull-Up Rig"},
                new String[]{"Romanian Deadlift", "Legs", "3 x 10", "Barbell"},
                new String[]{"Overhead Barbell Press", "Shoulders", "4 x 6-8", "Barbell"},
                new String[]{"Turf Sled Push", "Cardio", "6 x 25m", "Turf Sled"},
                new String[]{"Cable Rope Tricep Pushdown", "Arms", "3 x 12-15", "Cable Stack"},
                new String[]{"Hanging Leg Raises", "Core", "3 x 15", "Pull-Up Bar"}
        );
        for (String[] row : items) {
            Exercise ex = new Exercise();
            ex.setName(row[0]);
            ex.setCategory(row[1]);
            ex.setSetsReps(row[2]);
            ex.setEquipment(row[3]);
            exerciseRepo.save(ex);
        }
    }

    private Member createMemberWithUser(String name, String phone, String email, String address,
                                        LocalDate joined, String emergency, WorkoutPlan wp, String rawPass) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setRole(User.Role.MEMBER);
        userRepo.save(u);

        Member m = new Member();
        m.setUser(u);
        m.setFullName(name);
        m.setPhone(phone);
        m.setEmail(email);
        m.setAddress(address);
        m.setJoiningDate(joined);
        m.setEmergencyContact(emergency);
        m.setAssignedWorkoutPlan(wp);
        return memberRepo.save(m);
    }

    private Membership createMembership(Member m, MembershipPlan p, LocalDate start, LocalDate end,
                                        Membership.Status status, Membership.PaymentStatus payStatus) {
        Membership ms = new Membership();
        ms.setMember(m);
        ms.setPlan(p);
        ms.setStartDate(start);
        ms.setEndDate(end);
        ms.setStatus(status);
        ms.setPaymentStatus(payStatus);
        return membershipRepo.save(ms);
    }

    private void assignTrainer(Member m, Trainer t, String slot, String notes) {
        TrainerAssignment ta = new TrainerAssignment();
        ta.setMember(m);
        ta.setTrainer(t);
        ta.setScheduleSlot(slot);
        ta.setNotes(notes);
        assignmentRepo.save(ta);
    }

    private void seedAttendance(Member m, LocalDate date, LocalDateTime in, LocalDateTime out, Attendance.Status status) {
        Attendance att = new Attendance();
        att.setMember(m);
        att.setAttendanceDate(date);
        att.setCheckInTime(in);
        att.setCheckOutTime(out);
        att.setStatus(status);
        if (out != null) {
            att.setDurationMinutes((int) java.time.Duration.between(in, out).toMinutes());
        }
        attendanceRepo.save(att);
    }

    private void seedPayment(String receipt, Member m, Membership ms, MembershipPlan plan, String amt,
                             Payment.Method method, Payment.Status status, boolean verified, LocalDateTime paidAt) {
        Payment p = new Payment();
        p.setReceiptNumber(receipt);
        p.setMember(m);
        p.setMembership(ms);
        p.setPlan(plan);
        p.setAmount(new BigDecimal(amt));
        p.setPaymentMethod(method);
        p.setPaymentStatus(status);
        p.setGatewayVerified(verified);
        p.setPaidAt(paidAt);
        p.setTransactionRef(verified ? "pay_fz_verified_seed" : (method == Payment.Method.UPI ? "UPI-SEED-001" : "CASH-SEED"));
        paymentRepo.save(p);
    }

    private void seedProgress(Member m, LocalDate date, String wt, String bf, String sq, String bp, String notes) {
        FitnessProgress fp = new FitnessProgress();
        fp.setMember(m);
        fp.setRecordedDate(date);
        fp.setWeightKg(new BigDecimal(wt));
        fp.setBodyFatPct(new BigDecimal(bf));
        fp.setSquatPrKg(new BigDecimal(sq));
        fp.setBenchPrKg(new BigDecimal(bp));
        fp.setNotes(notes);
        progressRepo.save(fp);
    }
}