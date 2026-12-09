package com.fitzone.controller;

import com.fitzone.entity.Attendance;
import com.fitzone.entity.Member;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.AttendanceRepository;
import com.fitzone.repository.MemberRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/attendance")
public class AdminAttendanceController {
    private final AttendanceRepository attendanceRepo;
    private final MemberRepository memberRepo;

    public AdminAttendanceController(AttendanceRepository attendanceRepo, MemberRepository memberRepo) {
        this.attendanceRepo = attendanceRepo;
        this.memberRepo = memberRepo;
    }

    @GetMapping("/today")
    public List<Map<String, Object>> today() {
        return attendanceRepo.findByAttendanceDateOrderByCheckInTimeDesc(LocalDate.now())
                .stream().map(this::toDto).toList();
    }

    @GetMapping("/inside")
    public List<Map<String, Object>> currentlyInside() {
        return attendanceRepo.findByStatusOrderByCheckInTimeDesc(Attendance.Status.CHECKED_IN)
                .stream().map(this::toDto).toList();
    }

    @GetMapping("/history")
    public List<Map<String, Object>> history(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String month) {
        YearMonth ym = (month != null && !month.isBlank()) ? YearMonth.parse(month) : YearMonth.now();
        List<Attendance> list = attendanceRepo.findByAttendanceDateBetweenOrderByCheckInTimeDesc(ym.atDay(1), ym.atEndOfMonth());
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            list = list.stream()
                    .filter(a -> a.getMember().getFullName().toLowerCase().contains(q))
                    .toList();
        }
        return list.stream().map(this::toDto).toList();
    }

    @GetMapping("/monthly-report")
    public List<Map<String, Object>> monthlyReport(@RequestParam(required = false) String month) {
        YearMonth ym = (month != null && !month.isBlank()) ? YearMonth.parse(month) : YearMonth.now();
        List<Attendance> list = attendanceRepo.findByAttendanceDateBetweenOrderByCheckInTimeDesc(ym.atDay(1), ym.atEndOfMonth());
        Map<Long, List<Attendance>> grouped = list.stream().collect(Collectors.groupingBy(a -> a.getMember().getId()));
        List<Map<String, Object>> out = new ArrayList<>();
        for (List<Attendance> items : grouped.values()) {
            Member m = items.get(0).getMember();
            int totalMins = items.stream().mapToInt(a -> a.getDurationMinutes() != null ? a.getDurationMinutes() : 0).sum();
            out.add(Map.of(
                    "memberId", m.getId(),
                    "memberName", m.getFullName(),
                    "totalVisits", items.size(),
                    "totalDurationMinutes", totalMins,
                    "lastVisitDate", items.get(0).getAttendanceDate().toString()
            ));
        }
        return out;
    }

    @PostMapping("/check-in")
    public Map<String, Object> checkIn(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Member m = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));

        if (attendanceRepo.findFirstByMemberIdAndStatusOrderByCheckInTimeDesc(memberId, Attendance.Status.CHECKED_IN).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, m.getFullName() + " is already checked in!");
        }

        Attendance att = new Attendance();
        att.setMember(m);
        att.setAttendanceDate(LocalDate.now());
        att.setCheckInTime(LocalDateTime.now());
        att.setStatus(Attendance.Status.CHECKED_IN);
        att.setNotes(body.get("notes") != null ? String.valueOf(body.get("notes")) : "");
        return toDto(attendanceRepo.save(att));
    }

    @PostMapping("/check-out")
    public Map<String, Object> checkOut(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Attendance att = attendanceRepo.findFirstByMemberIdAndStatusOrderByCheckInTimeDesc(memberId, Attendance.Status.CHECKED_IN)
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Member is not currently checked in"));
        LocalDateTime outTime = LocalDateTime.now();
        att.setCheckOutTime(outTime);
        att.setDurationMinutes((int) Math.max(1, Duration.between(att.getCheckInTime(), outTime).toMinutes()));
        att.setStatus(Attendance.Status.CHECKED_OUT);
        return toDto(attendanceRepo.save(att));
    }

    private Map<String, Object> toDto(Attendance a) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", a.getId());
        map.put("memberId", a.getMember().getId());
        map.put("memberName", a.getMember().getFullName());
        map.put("attendanceDate", a.getAttendanceDate().toString());
        map.put("checkInTime", a.getCheckInTime().toString());
        map.put("checkOutTime", a.getCheckOutTime() != null ? a.getCheckOutTime().toString() : null);
        map.put("durationMinutes", a.getDurationMinutes());
        map.put("status", a.getStatus().name());
        return map;
    }
}
