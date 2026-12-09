package com.fitzone.repository;

import com.fitzone.entity.FitnessProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface FitnessProgressRepository extends JpaRepository<FitnessProgress, Long> {
    List<FitnessProgress> findByMemberIdOrderByRecordedDateAsc(Long memberId);
}
