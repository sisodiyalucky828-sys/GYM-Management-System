package com.fitzone.service;

import com.fitzone.entity.GymSettings;
import com.fitzone.entity.Member;
import com.fitzone.entity.Membership;
import com.fitzone.entity.NotificationLog;
import com.fitzone.repository.GymSettingsRepository;
import com.fitzone.repository.MembershipRepository;
import com.fitzone.repository.NotificationLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
public class NotificationService {
    private final NotificationLogRepository notificationRepo;
    private final MembershipRepository membershipRepo;
    private final GymSettingsRepository settingsRepo;
    private final JavaMailSender mailSender;

    @Value("${spring.mail.host:}")
    private String mailHost;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${fitzone.whatsapp.api-url:https://graph.facebook.com/v20.0}")
    private String whatsappApiUrl;

    @Value("${fitzone.whatsapp.phone-number-id:}")
    private String whatsappPhoneId;

    @Value("${fitzone.whatsapp.access-token:}")
    private String whatsappToken;

    @Value("${fitzone.owner.name:Lucky Parmar}")
    private String ownerName;

    @Value("${fitzone.owner.email:sisodiyalucky828@gmail.com}")
    private String ownerEmail;

    public NotificationService(
            NotificationLogRepository notificationRepo,
            MembershipRepository membershipRepo,
            GymSettingsRepository settingsRepo,
            @Autowired(required = false) JavaMailSender mailSender) {
        this.notificationRepo = notificationRepo;
        this.membershipRepo = membershipRepo;
        this.settingsRepo = settingsRepo;
        this.mailSender = mailSender;
    }

    public boolean isEmailConfigured() {
        return mailSender != null && mailHost != null && !mailHost.isBlank()
                && mailUsername != null && !mailUsername.isBlank();
    }

    public boolean isWhatsappConfigured() {
        String[] creds = resolveWhatsappCredentials();
        return creds[0] != null && !creds[0].isBlank() && creds[1] != null && !creds[1].isBlank();
    }

    private String[] resolveWhatsappCredentials() {
        GymSettings gs = settingsRepo.findById(1L).orElse(null);
        String phoneId = (gs != null && gs.getWhatsappPhoneNumberId() != null && !gs.getWhatsappPhoneNumberId().isBlank())
                ? gs.getWhatsappPhoneNumberId()
                : whatsappPhoneId;
        String token = (gs != null && gs.getWhatsappAccessToken() != null && !gs.getWhatsappAccessToken().isBlank())
                ? gs.getWhatsappAccessToken()
                : whatsappToken;
        return new String[]{phoneId, token};
    }

    public Map<String, Object> getChannelConfig() {
        String[] creds = resolveWhatsappCredentials();
        long pendingWhatsapp = notificationRepo.countByChannelAndDeliveryStatusIn(
                NotificationLog.Channel.WHATSAPP,
                List.of(NotificationLog.DeliveryStatus.QUEUED, NotificationLog.DeliveryStatus.FAILED));
        return Map.of(
                "inAppEnabled", true,
                "emailConfigured", isEmailConfigured(),
                "whatsappConfigured", isWhatsappConfigured(),
                "whatsappPhoneNumberId", creds[0] != null ? creds[0] : "",
                "pendingWhatsappCount", pendingWhatsapp
        );
    }

    @Transactional
    public Map<String, Object> saveWhatsappConfigAndFlush(String phoneNumberId, String accessToken) {
        GymSettings gs = settingsRepo.findById(1L).orElseGet(GymSettings::new);
        gs.setId(1L);
        gs.setWhatsappPhoneNumberId(phoneNumberId != null ? phoneNumberId.trim() : "");
        if (accessToken != null && !accessToken.isBlank()) {
            gs.setWhatsappAccessToken(accessToken.trim());
        }
        settingsRepo.save(gs);
        return retryPendingWhatsapp();
    }

    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void scheduledPendingWhatsappFlush() {
        if (isWhatsappConfigured()) {
            retryPendingWhatsapp();
        }
    }

    @Transactional
    public Map<String, Object> retryPendingWhatsapp() {
        List<NotificationLog> pending = notificationRepo.findByChannelAndDeliveryStatusInOrderByCreatedAtAsc(
                NotificationLog.Channel.WHATSAPP,
                List.of(NotificationLog.DeliveryStatus.QUEUED, NotificationLog.DeliveryStatus.FAILED));

        int sent = 0;
        int failed = 0;
        for (NotificationLog log : pending) {
            deliverWhatsapp(log, log.getRecipientContact(), log.getMessage());
            notificationRepo.save(log);
            if (log.getDeliveryStatus() == NotificationLog.DeliveryStatus.SENT) {
                sent++;
            } else {
                failed++;
            }
        }
        return Map.of(
                "processed", pending.size(),
                "sent", sent,
                "failed", failed,
                "whatsappConfigured", isWhatsappConfigured()
        );
    }

    @Transactional
    public NotificationLog markSentManually(Long id) {
        NotificationLog log = notificationRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        log.setDeliveryStatus(NotificationLog.DeliveryStatus.SENT);
        log.setProviderResponse("Sent manually via WhatsApp Web");
        return notificationRepo.save(log);
    }

    @Scheduled(cron = "0 0 8 * * *")
    @Transactional
    public int scheduledExpirySweep() {
        return runExpirySweep();
    }

    @Transactional
    public int runExpirySweep() {
        LocalDate today = LocalDate.now();
        List<Membership> all = membershipRepo.findAll();
        int sentCount = 0;

        for (Membership ms : all) {
            if (ms.getStatus() == Membership.Status.CANCELLED) continue;
            long daysLeft = ChronoUnit.DAYS.between(today, ms.getEndDate());
            Member member = ms.getMember();

            if (daysLeft < 0 && ms.getStatus() != Membership.Status.EXPIRED) {
                ms.setStatus(Membership.Status.EXPIRED);
                membershipRepo.save(ms);
            } else if (daysLeft >= 0 && daysLeft <= 7 && ms.getStatus() != Membership.Status.EXPIRING_SOON) {
                ms.setStatus(Membership.Status.EXPIRING_SOON);
                membershipRepo.save(ms);
            } else if (daysLeft > 7 && ms.getStatus() != Membership.Status.ACTIVE) {
                ms.setStatus(Membership.Status.ACTIVE);
                membershipRepo.save(ms);
            }

            if (daysLeft == 7) {
                sentCount += dispatchMemberMultiChannel(
                        member,
                        "EXPIRY_REMINDER_7D",
                        "Membership Expiring in 7 Days",
                        "Hi " + member.getFullName() + ", your " + ms.getPlan().getName()
                                + " membership expires on " + ms.getEndDate() + ". Renew early to keep uninterrupted access!",
                        "REM7D-" + ms.getId() + "-" + ms.getEndDate());

                sentCount += dispatchOwnerAlert(
                        member,
                        "OWNER_UPCOMING_EXPIRY",
                        "Upcoming Expiry (7 Days): " + member.getFullName(),
                        member.getFullName() + "'s " + ms.getPlan().getName() + " plan expires on " + ms.getEndDate(),
                        "OWN7D-" + ms.getId() + "-" + ms.getEndDate());
            } else if (daysLeft == 3) {
                sentCount += dispatchMemberMultiChannel(
                        member,
                        "EXPIRY_REMINDER_3D",
                        "Urgent: 3 Days Left on Membership",
                        "Hi " + member.getFullName() + ", only 3 days remain on your "
                                + ms.getPlan().getName() + " plan (ends " + ms.getEndDate() + ").",
                        "REM3D-" + ms.getId() + "-" + ms.getEndDate());

                sentCount += dispatchOwnerAlert(
                        member,
                        "OWNER_UPCOMING_EXPIRY",
                        "Upcoming Expiry (3 Days): " + member.getFullName(),
                        member.getFullName() + "'s membership ends in 3 days (" + ms.getEndDate() + ").",
                        "OWN3D-" + ms.getId() + "-" + ms.getEndDate());
            } else if (daysLeft == 0) {
                sentCount += dispatchMemberMultiChannel(
                        member,
                        "EXPIRY_TODAY",
                        "Your FITZONE Membership Expires Today",
                        "Hi " + member.getFullName() + ", your FITZONE membership expires today ("
                                + ms.getEndDate() + "). Renew inside your member portal or front desk.",
                        "REM0D-" + ms.getId() + "-" + ms.getEndDate());

                sentCount += dispatchOwnerAlert(
                        member,
                        "OWNER_EXPIRY_TODAY",
                        "Membership Expiring Today: " + member.getFullName(),
                        member.getFullName() + "'s membership expires today (" + ms.getEndDate() + ").",
                        "OWN0D-" + ms.getId() + "-" + ms.getEndDate());
            } else if (daysLeft < 0 && daysLeft >= -3) {
                sentCount += dispatchOwnerAlert(
                        member,
                        "OWNER_EXPIRED_ALERT",
                        "Membership Expired: " + member.getFullName(),
                        member.getFullName() + "'s " + ms.getPlan().getName() + " plan expired on " + ms.getEndDate() + ".",
                        "OWNEXP-" + ms.getId() + "-" + ms.getEndDate());
            }
        }
        return sentCount;
    }

    @Transactional
    public void sendRenewalConfirmation(Member member, Membership ms) {
        String msg = "Hi " + member.getFullName() + ", your " + ms.getPlan().getName()
                + " membership is active from " + ms.getStartDate() + " until " + ms.getEndDate() + ". Welcome back!";
        dispatchMemberMultiChannel(
                member,
                "RENEWAL_CONFIRMATION",
                "Membership Activated / Renewed",
                msg,
                "REN-" + ms.getId() + "-" + System.currentTimeMillis());
    }

    @Transactional
    public NotificationLog sendCustom(Member member, NotificationLog.Channel channel, String title, String message) {
        return createAndDeliver(
                member,
                NotificationLog.RecipientRole.MEMBER,
                member.getFullName(),
                channel == NotificationLog.Channel.WHATSAPP ? member.getPhone() : member.getEmail(),
                "MANUAL_ALERT",
                channel,
                title,
                message,
                null
        );
    }

    private int dispatchMemberMultiChannel(Member member, String triggerType, String title, String message, String dedupeBase) {
        int count = 0;
        if (!notificationRepo.existsByDedupeKey(dedupeBase + "-IN_APP")) {
            createAndDeliver(member, NotificationLog.RecipientRole.MEMBER, member.getFullName(),
                    member.getEmail(), triggerType, NotificationLog.Channel.IN_APP, title, message, dedupeBase + "-IN_APP");
            count++;
        }
        if (!notificationRepo.existsByDedupeKey(dedupeBase + "-EMAIL")) {
            createAndDeliver(member, NotificationLog.RecipientRole.MEMBER, member.getFullName(),
                    member.getEmail(), triggerType, NotificationLog.Channel.EMAIL, title, message, dedupeBase + "-EMAIL");
            count++;
        }
        if (!notificationRepo.existsByDedupeKey(dedupeBase + "-WHATSAPP")) {
            createAndDeliver(member, NotificationLog.RecipientRole.MEMBER, member.getFullName(),
                    member.getPhone(), triggerType, NotificationLog.Channel.WHATSAPP, title, message, dedupeBase + "-WHATSAPP");
            count++;
        }
        return count;
    }

    private int dispatchOwnerAlert(Member member, String triggerType, String title, String message, String dedupeBase) {
        if (notificationRepo.existsByDedupeKey(dedupeBase + "-OWNER")) return 0;
        String activeOwnerEmail = settingsRepo.findById(1L)
                .map(GymSettings::getClubEmail)
                .filter(s -> s != null && !s.isBlank())
                .orElse(ownerEmail);
        createAndDeliver(member, NotificationLog.RecipientRole.ADMIN, ownerName, activeOwnerEmail,
                triggerType, NotificationLog.Channel.IN_APP, title, message, dedupeBase + "-OWNER");
        return 1;
    }

    private NotificationLog createAndDeliver(
            Member member,
            NotificationLog.RecipientRole role,
            String recipientName,
            String contact,
            String triggerType,
            NotificationLog.Channel channel,
            String title,
            String message,
            String dedupeKey) {

        NotificationLog log = new NotificationLog();
        log.setMember(member);
        log.setRecipientRole(role);
        log.setRecipientName(recipientName);
        log.setRecipientContact(contact);
        log.setTriggerType(triggerType);
        log.setChannel(channel);
        log.setTitle(title);
        log.setMessage(message);
        log.setDedupeKey(dedupeKey);

        if (channel == NotificationLog.Channel.IN_APP) {
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.SENT);
            log.setProviderResponse("Delivered to FITZONE In-App Inbox");
        } else if (channel == NotificationLog.Channel.EMAIL) {
            deliverEmail(log, contact, title, message);
        } else if (channel == NotificationLog.Channel.WHATSAPP) {
            deliverWhatsapp(log, contact, message);
        }
        return notificationRepo.save(log);
    }

    private void deliverEmail(NotificationLog log, String to, String subject, String body) {
        if (!isEmailConfigured() || to == null || to.isBlank()) {
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.QUEUED);
            log.setProviderResponse("SMTP credentials not configured (set SPRING_MAIL_* env vars)");
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(to);
            msg.setSubject("[FITZONE] " + subject);
            msg.setText(body);
            mailSender.send(msg);
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.SENT);
            log.setProviderResponse("Sent via SMTP (" + mailHost + ")");
        } catch (Exception ex) {
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.FAILED);
            log.setProviderResponse("SMTP error: " + ex.getMessage());
        }
    }

    private void deliverWhatsapp(NotificationLog log, String phone, String message) {
        String[] creds = resolveWhatsappCredentials();
        String activePhoneId = creds[0];
        String activeToken = creds[1];
        if (activePhoneId == null || activePhoneId.isBlank() || activeToken == null || activeToken.isBlank()
                || phone == null || phone.isBlank()) {
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.QUEUED);
            log.setProviderResponse("Pending: configure WhatsApp Cloud API or send via WhatsApp Web");
            return;
        }
        try {
            String normalized = phone.replaceAll("[^0-9]", "");
            if (normalized.length() == 10) {
                normalized = "91" + normalized;
            }
            String safeMsg = (message != null ? message : "")
                    .replace("\\", "\\\\")
                    .replace("\"", "\\\"")
                    .replace("\r", "")
                    .replace("\n", "\\n");
            String jsonBody = "{\"messaging_product\":\"whatsapp\",\"to\":\"" + normalized
                    + "\",\"type\":\"text\",\"text\":{\"body\":\"" + safeMsg + "\"}}";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(whatsappApiUrl + "/" + activePhoneId + "/messages"))
                    .header("Authorization", "Bearer " + activeToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();
            HttpResponse<String> response = HttpClient.newHttpClient().send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.setDeliveryStatus(NotificationLog.DeliveryStatus.SENT);
                log.setProviderResponse("WhatsApp Cloud API 200 OK");
            } else {
                log.setDeliveryStatus(NotificationLog.DeliveryStatus.FAILED);
                log.setProviderResponse("WhatsApp API HTTP " + response.statusCode() + ": " + response.body());
            }
        } catch (Exception ex) {
            log.setDeliveryStatus(NotificationLog.DeliveryStatus.FAILED);
            log.setProviderResponse("WhatsApp error: " + ex.getMessage());
        }
    }
}
