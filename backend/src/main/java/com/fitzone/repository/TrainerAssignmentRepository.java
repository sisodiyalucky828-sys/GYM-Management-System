package com.fitzone.repository;

import com.fitzone.entity.TrainerAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TrainerAssignmentRepository extends JpaRepository<TrainerAssignment, Long> {
    List<TrainerAssignment> findByActiveTrueOrderByAssignedAtDesc();
    Optional<TrainerAssignment> findFirstByMemberIdAndActiveTrueOrderByAssignedAtDesc(Long memberId);
    List<TrainerAssignment> findByMemberIdAndActiveTrue(Long memberId);
}
