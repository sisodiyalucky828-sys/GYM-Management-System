package com.fitzone.repository;

import com.fitzone.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findAllByOrderByCreatedAtDesc();
    List<Payment> findByPaymentStatusOrderByCreatedAtDesc(Payment.Status status);
    List<Payment> findByMemberIdOrderByCreatedAtDesc(Long memberId);
    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);
    List<Payment> findByPaymentStatusAndPaidAtBetween(Payment.Status status, LocalDateTime start, LocalDateTime end);
    long countByPaymentStatusIn(List<Payment.Status> statuses);
}
