package com.fitzone.repository;

import com.fitzone.entity.Member;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MemberRepository extends JpaRepository<Member, Long> {
    Optional<Member> findByUserId(Long userId);
    Optional<Member> findByEmailIgnoreCase(String email);
    Optional<Member> findByPhone(String phone);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPhone(String phone);
    long countByJoiningDateGreaterThanEqual(LocalDate date);
    List<Member> findByJoiningDateBetweenOrderByJoiningDateDesc(LocalDate start, LocalDate end);

    @Query("SELECT m FROM Member m WHERE LOWER(m.fullName) LIKE LOWER(CONCAT('%', :q, '%')) OR m.phone LIKE CONCAT('%', :q, '%') ORDER BY m.id DESC")
    List<Member> searchByNameOrPhone(@Param("q") String q);
}
