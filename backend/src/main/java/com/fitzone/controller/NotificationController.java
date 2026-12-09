package com.fitzone.controller;

import com.fitzone.entity.Member;
import com.fitzone.entity.NotificationLog;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.NotificationLogRepository;
import com.fitzone.service.NotificationService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/admin/notifications")
public class NotificationController {
    private final NotificationLogRepository notificationRepo;
    private final MemberRepository memberRepo;
    private final NotificationService notificationService;

    public NotificationController(
            NotificationLogRepository notificationRepo,
            MemberRepository memberRepo,
            NotificationService notificationService) {
        this.notificationRepo = notificationRepo;
        this.memberRepo = memberRepo;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<Map<String, Object>> history() {
        return notificationRepo.findAllByOrderByCreatedAtDesc().stream().map(n -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", n.getId());
            m.put("recipientRole", n.getRecipientRole().name());
            m.put("recipientName", n.getRecipientName());
            m.put("recipientContact", n.getRecipientContact());
            m.put("triggerType", n.getTriggerType());
            m.put("channel", n.getChannel().name());
            m.put("title", n.getTitle());
            m.put("message", n.getMessage());
            m.put("deliveryStatus", n.getDeliveryStatus().name());
            m.put("providerResponse", n.getProviderResponse());
            m.put("isRead", n.isRead());
            m.put("createdAt", n.getCreatedAt().toString());
            return m;
        }).toList();
    }

    @GetMapping("/config")
    public Map<String, Object> channelConfig() {
        return notificationService.getChannelConfig();
    }

    @PostMapping("/whatsapp-config")
    public Map<String, Object> saveWhatsappConfig(@RequestBody Map<String, String> body) {
        return notificationService.saveWhatsappConfigAndFlush(
                body.getOrDefault("phoneNumberId", ""),
                body.getOrDefault("accessToken", "")
        );
    }

    @PostMapping("/retry-pending-whatsapp")
    public Map<String, Object> retryPendingWhatsapp() {
        return notificationService.retryPendingWhatsapp();
    }

    @PutMapping("/{id}/mark-sent")
    public Map<String, Object> markSent(@PathVariable Long id) {
        NotificationLog updated = notificationService.markSentManually(id);
        return Map.of("id", updated.getId(), "deliveryStatus", updated.getDeliveryStatus().name());
    }

    @PostMapping("/run-expiry-sweep")
    public Map<String, Object> runSweep() {
        int sent = notificationService.runExpirySweep();
        return Map.of("sentCount", sent);
    }

    @PostMapping("/send")
    public Map<String, Object> sendCustom(@RequestBody Map<String, Object> body) {
        Long memberId = Long.valueOf(String.valueOf(body.get("memberId")));
        Member member = memberRepo.findById(memberId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Member not found"));
        NotificationLog.Channel ch = NotificationLog.Channel.valueOf(String.valueOf(body.getOrDefault("channel", "IN_APP")).toUpperCase());
        String title = String.valueOf(body.getOrDefault("title", "FITZONE Notification"));
        String message = String.valueOf(body.getOrDefault("message", ""));
        NotificationLog saved = notificationService.sendCustom(member, ch, title, message);
        return Map.of("id", saved.getId(), "deliveryStatus", saved.getDeliveryStatus().name());
    }
}
