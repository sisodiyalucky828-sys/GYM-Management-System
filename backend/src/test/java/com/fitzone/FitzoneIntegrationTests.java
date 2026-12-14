package com.fitzone;

import com.fitzone.entity.Payment;
import com.fitzone.repository.PaymentRepository;
import com.fitzone.service.PaymentGatewayService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class FitzoneIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PaymentRepository paymentRepo;

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> body = objectMapper.readValue(res.getResponse().getContentAsString(), new TypeReference<>() {});
        return String.valueOf(body.get("token"));
    }

    @Test
    void rbacBlocksUnauthenticatedAndMemberAccessToAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isUnauthorized());

        String memberToken = loginAndGetToken("aarav@fitzone.fit", "Member@123");
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/member/dashboard")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.member.email").value("aarav@fitzone.fit"));
    }

    @Test
    void adminCrudAttendanceNotificationsAndReportsWorkEndToEnd() throws Exception {
        String adminToken = loginAndGetToken("owner@fitzone.fit", "Admin@123");

        // 1. Dashboard stats
        mockMvc.perform(get("/api/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMembers").isNumber())
                .andExpect(jsonPath("$.monthlyRevenue").isNumber());

        // 2. Add New Member
        MvcResult addRes = mockMvc.perform(post("/api/admin/members")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Test Athlete",
                                "phone", "+919900112233",
                                "email", "testathlete@fitzone.fit",
                                "address", "Koramangala",
                                "emergencyContact", "+919900112200",
                                "planId", 1
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Test Athlete"))
                .andReturn();
        Map<String, Object> createdMember = objectMapper.readValue(addRes.getResponse().getContentAsString(), new TypeReference<>() {});
        Number newMemberId = (Number) createdMember.get("id");

        // 3. Search by phone
        mockMvc.perform(get("/api/admin/members?search=9900112233")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].email").value("testathlete@fitzone.fit"));

        // 4. Attendance Check-In & Check-Out
        mockMvc.perform(post("/api/admin/attendance/check-in")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("memberId", newMemberId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHECKED_IN"));

        mockMvc.perform(post("/api/admin/attendance/check-out")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("memberId", newMemberId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CHECKED_OUT"));

        // 5. Notification logs present from expiry sweep
        MvcResult notifRes = mockMvc.perform(get("/api/admin/notifications")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        List<Map<String, Object>> logs = objectMapper.readValue(notifRes.getResponse().getContentAsString(), new TypeReference<>() {});
        assertThat(logs).isNotEmpty();

        // 6. PDF & Excel Reports return real binary documents
        MvcResult pdfRes = mockMvc.perform(get("/api/admin/reports/membership/export/pdf")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(new String(pdfRes.getResponse().getContentAsByteArray(), 0, 4)).isEqualTo("%PDF");

        MvcResult xlsxRes = mockMvc.perform(get("/api/admin/reports/revenue/export/excel")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        assertThat(new String(xlsxRes.getResponse().getContentAsByteArray(), 0, 2)).isEqualTo("PK");
    }

    @Test
    void onlinePaymentRequiresValidHmacSignatureBeforePaid() throws Exception {
        String memberToken = loginAndGetToken("aarav@fitzone.fit", "Member@123");

        // Get memberId
        MvcResult dashRes = mockMvc.perform(get("/api/member/dashboard")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> dash = objectMapper.readValue(dashRes.getResponse().getContentAsString(), new TypeReference<>() {});
        Map<String, Object> member = (Map<String, Object>) dash.get("member");
        Number memberId = (Number) member.get("id");

        // Initiate online order
        MvcResult initRes = mockMvc.perform(post("/api/payments/online/initiate")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "memberId", memberId,
                                "planId", 1
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        Map<String, Object> order = objectMapper.readValue(initRes.getResponse().getContentAsString(), new TypeReference<>() {});
        Long paymentId = ((Number) order.get("paymentId")).longValue();
        String orderId = String.valueOf(order.get("gatewayOrderId"));
        String payId = String.valueOf(order.get("sandboxPaymentId"));
        String validSig = String.valueOf(order.get("sandboxExpectedSignature"));

        // Confirm status is PENDING_VERIFICATION, NOT PAID
        Payment pending = paymentRepo.findById(paymentId).orElseThrow();
        assertThat(pending.getPaymentStatus()).isEqualTo(Payment.Status.PENDING_VERIFICATION);
        assertThat(pending.isGatewayVerified()).isFalse();

        // Tampered signature MUST fail
        mockMvc.perform(post("/api/payments/online/verify")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "paymentId", paymentId,
                                "gatewayOrderId", orderId,
                                "gatewayPaymentId", payId,
                                "gatewaySignature", "tampered_bad_sig"
                        ))))
                .andExpect(status().isBadRequest());

        Payment failed = paymentRepo.findById(paymentId).orElseThrow();
        assertThat(failed.getPaymentStatus()).isEqualTo(Payment.Status.FAILED);

        // Valid signature succeeds and marks PAID + verified
        mockMvc.perform(post("/api/payments/online/verify")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "paymentId", paymentId,
                                "gatewayOrderId", orderId,
                                "gatewayPaymentId", payId,
                                "gatewaySignature", validSig
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"))
                .andExpect(jsonPath("$.gatewayVerified").value(true));
    }

    @Test
    void corsPreflightAndMemberRegistrationWorkAcrossLocalOrigins() throws Exception {
        for (String origin : List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://[::1]:5173",
                "http://localhost:5174",
                "https://gym-management-system-mu-dun.vercel.app",
                "https://gym-management-system-git-main-lucky.vercel.app")) {
            mockMvc.perform(options("/api/auth/login")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "POST")
                            .header("Access-Control-Request-Headers", "content-type,authorization"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin))
                    .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

            mockMvc.perform(options("/api/auth/register")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "POST")
                            .header("Access-Control-Request-Headers", "content-type,authorization"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin))
                    .andExpect(header().string("Access-Control-Allow-Credentials", "true"));

            mockMvc.perform(options("/api/admin/members")
                            .header("Origin", origin)
                            .header("Access-Control-Request-Method", "GET")
                            .header("Access-Control-Request-Headers", "authorization"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));
        }

        // Untrusted origin must still be blocked
        mockMvc.perform(options("/api/auth/register")
                        .header("Origin", "https://evil.example.com")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());

        // Full Member Registration workflow from allowed origin
        MvcResult regRes = mockMvc.perform(post("/api/auth/register")
                        .header("Origin", "http://[::1]:5173")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Priya Nair",
                                "email", "priya.nair@fitzone.fit",
                                "password", "Member@123",
                                "phone", "+919876500112",
                                "address", "Indiranagar",
                                "emergencyContact", "+919876500113"
                        ))))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://[::1]:5173"))
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("MEMBER"))
                .andReturn();

        Map<String, Object> regBody = objectMapper.readValue(regRes.getResponse().getContentAsString(), new TypeReference<>() {});
        String newToken = String.valueOf(regBody.get("token"));

        mockMvc.perform(get("/api/member/dashboard")
                        .header("Authorization", "Bearer " + newToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.member.fullName").value("Priya Nair"));

        // Reusing Admin email on registration MUST fail (409 Conflict)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Duplicate Admin Email",
                                "email", "owner@fitzone.fit",
                                "password", "Member@999",
                                "phone", "+919876500991"
                        ))))
                .andExpect(status().isConflict());

        // Reusing Admin password on registration MUST fail (400 Bad Request)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Same Password Member",
                                "email", "unique.member@fitzone.fit",
                                "password", "Admin@123",
                                "phone", "+919876500992"
                        ))))
                .andExpect(status().isBadRequest());

        // Reusing an already registered Member email MUST fail (409 Conflict)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Duplicate Member Email",
                                "email", "PRIYA.NAIR@FITZONE.FIT",
                                "password", "Member@999",
                                "phone", "+919876500993"
                        ))))
                .andExpect(status().isConflict());
    }

    @Test
    void adminSettingsUpdatesEmailPhonePasswordAndPublicContact() throws Exception {
        String adminToken = loginAndGetToken("owner@fitzone.fit", "Admin@123");

        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Pushpa Owner",
                                "email", "pushpa.owner@gmail.com",
                                "phone", "+91 99887 76655",
                                "clubPhone", "+91 99887 76655",
                                "clubEmail", "pushpa.owner@gmail.com",
                                "currentPassword", "Admin@123",
                                "newPassword", "NewAdmin@456"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("pushpa.owner@gmail.com"))
                .andExpect(jsonPath("$.settings.clubPhone").value("+91 99887 76655"));

        // Verify public overview shows updated Gmail and phone
        mockMvc.perform(get("/api/public/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.contact.clubEmail").value("pushpa.owner@gmail.com"))
                .andExpect(jsonPath("$.contact.clubPhone").value("+91 99887 76655"));

        // Verify login works with updated Gmail & password
        String updatedToken = loginAndGetToken("pushpa.owner@gmail.com", "NewAdmin@456");

        // Restore original seeded owner email & password so sibling tests remain order-independent
        mockMvc.perform(put("/api/admin/settings")
                        .header("Authorization", "Bearer " + updatedToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Vikram Singh (Owner)",
                                "email", "owner@fitzone.fit",
                                "phone", "+91 98765 43210",
                                "clubPhone", "+91 98765 43210",
                                "clubEmail", "support@fitzone.fit",
                                "currentPassword", "NewAdmin@456",
                                "newPassword", "Admin@123"
                        ))))
                .andExpect(status().isOk());

        // Verify pending WhatsApp retry endpoint with restored owner token
        String restoredToken = loginAndGetToken("owner@fitzone.fit", "Admin@123");
        mockMvc.perform(post("/api/admin/notifications/retry-pending-whatsapp")
                        .header("Authorization", "Bearer " + restoredToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.processed").isNumber());
    }
}
