package com.fitzone.repository;

import com.fitzone.entity.NotificationLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
    List<NotificationLog> findAllByOrderByCreatedAtDesc();
    List<NotificationLog> findByMemberIdOrderByCreatedAtDesc(Long memberId);
    List<NotificationLog> findByChannelAndDeliveryStatusInOrderByCreatedAtAsc(
            NotificationLog.Channel channel,
            List<NotificationLog.DeliveryStatus> statuses);
    long countByChannelAndDeliveryStatusIn(
            NotificationLog.Channel channel,
            List<NotificationLog.DeliveryStatus> statuses);
    boolean existsByDedupeKey(String dedupeKey);
}
