package com.fitzone.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "gym_settings")
public class GymSettings {
    @Id
    private Long id = 1L;

    @Column(name = "club_name", nullable = false, length = 120)
    private String clubName = "FITZONE Performance Club";

    @Column(name = "club_email", nullable = false, length = 150)
    private String clubEmail = "sisodiyalucky828@gmail.com";

    @Column(name = "club_phone", nullable = false, length = 30)
    private String clubPhone = "+91 88397 15938";

    @Column(name = "club_address", nullable = false, length = 255)
    private String clubAddress = "42 Velocity Square, 100ft Road, Indiranagar, Bengaluru 560038";

    @Column(name = "club_hours", nullable = false, length = 200)
    private String clubHours = "Mon–Sun: 5:00 AM – 11:00 PM • 24/7 Keycard Access for 6M & 12M Members";

    @Column(name = "whatsapp_phone_number_id", length = 100)
    private String whatsappPhoneNumberId;

    @Column(name = "whatsapp_access_token", length = 500)
    private String whatsappAccessToken;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void onUpdate() { this.updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getClubName() { return clubName; }
    public void setClubName(String clubName) { this.clubName = clubName; }
    public String getClubEmail() { return clubEmail; }
    public void setClubEmail(String clubEmail) { this.clubEmail = clubEmail; }
    public String getClubPhone() { return clubPhone; }
    public void setClubPhone(String clubPhone) { this.clubPhone = clubPhone; }
    public String getClubAddress() { return clubAddress; }
    public void setClubAddress(String clubAddress) { this.clubAddress = clubAddress; }
    public String getClubHours() { return clubHours; }
    public void setClubHours(String clubHours) { this.clubHours = clubHours; }
    public String getWhatsappPhoneNumberId() { return whatsappPhoneNumberId; }
    public void setWhatsappPhoneNumberId(String whatsappPhoneNumberId) { this.whatsappPhoneNumberId = whatsappPhoneNumberId; }
    public String getWhatsappAccessToken() { return whatsappAccessToken; }
    public void setWhatsappAccessToken(String whatsappAccessToken) { this.whatsappAccessToken = whatsappAccessToken; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
