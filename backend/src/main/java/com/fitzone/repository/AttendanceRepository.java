package com.fitzone.repository;

import com.fitzone.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByAttendanceDateOrderByCheckInTimeDesc(LocalDate date);
    List<Attendance> findByStatusOrderByCheckInTimeDesc(Attendance.Status status);
    Optional<Attendance> findFirstByMemberIdAndStatusOrderByCheckInTimeDesc(Long memberId, Attendance.Status status);
    List<Attendance> findByMemberIdOrderByCheckInTimeDesc(Long memberId);
    List<Attendance> findByAttendanceDateBetweenOrderByCheckInTimeDesc(LocalDate start, LocalDate end);
    long countByAttendanceDate(LocalDate date);
    long countByMemberIdAndAttendanceDateBetween(Long memberId, LocalDate start, LocalDate end);
}
