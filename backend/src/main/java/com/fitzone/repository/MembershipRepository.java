package com.fitzone.repository;

import com.fitzone.entity.Membership;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MembershipRepository extends JpaRepository<Membership, Long> {
    List<Membership> findByMemberIdOrderByStartDateDesc(Long memberId);
    Optional<Membership> findFirstByMemberIdOrderByEndDateDesc(Long memberId);
    List<Membership> findByStatusOrderByEndDateAsc(Membership.Status status);
    List<Membership> findByStatusInOrderByEndDateAsc(List<Membership.Status> statuses);
    List<Membership> findByEndDateBetweenAndStatusNot(LocalDate start, LocalDate end, Membership.Status excludeStatus);
    long countByStatus(Membership.Status status);
    long countByStatusIn(List<Membership.Status> statuses);
}
