package com.fitzone.repository;

import com.fitzone.entity.MembershipPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface MembershipPlanRepository extends JpaRepository<MembershipPlan, Long> {
    List<MembershipPlan> findByActiveTrueOrderByDurationMonthsAsc();
    Optional<MembershipPlan> findByNameIgnoreCase(String name);
}
