package com.fitzone.service;

import com.fitzone.entity.Attendance;
import com.fitzone.entity.Member;
import com.fitzone.entity.Membership;
import com.fitzone.entity.Payment;
import com.fitzone.exception.ApiException;
import com.fitzone.repository.AttendanceRepository;
import com.fitzone.repository.MemberRepository;
import com.fitzone.repository.MembershipRepository;
import com.fitzone.repository.PaymentRepository;
import com.lowagie.text.Document;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ReportExportService {
    private final AttendanceRepository attendanceRepo;
    private final MembershipRepository membershipRepo;
    private final PaymentRepository paymentRepo;
    private final MemberRepository memberRepo;

    public ReportExportService(
            AttendanceRepository attendanceRepo,
            MembershipRepository membershipRepo,
            PaymentRepository paymentRepo,
            MemberRepository memberRepo) {
        this.attendanceRepo = attendanceRepo;
        this.membershipRepo = membershipRepo;
        this.paymentRepo = paymentRepo;
        this.memberRepo = memberRepo;
    }

    public record ReportPayload(String title, List<String> columns, List<List<String>> rows) {}

    public ReportPayload buildReport(String type, String monthStr, String dateStr) {
        LocalDate targetDate = (dateStr != null && !dateStr.isBlank()) ? LocalDate.parse(dateStr) : LocalDate.now();
        YearMonth ym = (monthStr != null && !monthStr.isBlank()) ? YearMonth.parse(monthStr) : YearMonth.now();
        LocalDate monthStart = ym.atDay(1);
        LocalDate monthEnd = ym.atEndOfMonth();

        return switch (type) {
            case "daily-attendance" -> {
                List<Attendance> list = attendanceRepo.findByAttendanceDateOrderByCheckInTimeDesc(targetDate);
                List<List<String>> rows = list.stream().map(a -> List.of(
                        a.getMember().getFullName(),
                        a.getMember().getPhone(),
                        a.getAttendanceDate().toString(),
                        a.getCheckInTime().toLocalTime().withNano(0).toString(),
                        a.getCheckOutTime() != null ? a.getCheckOutTime().toLocalTime().withNano(0).toString() : "Inside",
                        a.getDurationMinutes() != null ? a.getDurationMinutes() + " min" : "Active"
                )).toList();
                yield new ReportPayload("Daily Attendance Report (" + targetDate + ")",
                        List.of("Member", "Phone", "Date", "Check-In", "Check-Out", "Duration"), rows);
            }
            case "monthly-attendance" -> {
                List<Attendance> list = attendanceRepo.findByAttendanceDateBetweenOrderByCheckInTimeDesc(monthStart, monthEnd);
                Map<Long, List<Attendance>> byMember = list.stream().collect(Collectors.groupingBy(a -> a.getMember().getId()));
                List<List<String>> rows = byMember.values().stream().map(items -> {
                    Member m = items.get(0).getMember();
                    int mins = items.stream().mapToInt(a -> a.getDurationMinutes() != null ? a.getDurationMinutes() : 0).sum();
                    return List.of(m.getFullName(), m.getPhone(), String.valueOf(items.size()), mins + " mins", items.get(0).getAttendanceDate().toString());
                }).toList();
                yield new ReportPayload("Monthly Attendance Report (" + ym + ")",
                        List.of("Member", "Phone", "Total Visits", "Total Minutes", "Last Visit"), rows);
            }
            case "membership" -> {
                List<Membership> list = membershipRepo.findAll();
                List<List<String>> rows = list.stream().map(ms -> List.of(
                        ms.getMember().getFullName(),
                        ms.getPlan().getName(),
                        ms.getStartDate().toString(),
                        ms.getEndDate().toString(),
                        ms.getStatus().name(),
                        ms.getPaymentStatus().name()
                )).toList();
                yield new ReportPayload("Membership Report",
                        List.of("Member", "Plan", "Start Date", "Expiry Date", "Status", "Payment"), rows);
            }
            case "expired-membership" -> {
                List<Membership> list = membershipRepo.findByStatusOrderByEndDateAsc(Membership.Status.EXPIRED);
                List<List<String>> rows = list.stream().map(ms -> List.of(
                        ms.getMember().getFullName(),
                        ms.getMember().getPhone(),
                        ms.getPlan().getName(),
                        ms.getEndDate().toString(),
                        ms.getStatus().name()
                )).toList();
                yield new ReportPayload("Expired Memberships Report",
                        List.of("Member", "Phone", "Last Plan", "Expired On", "Status"), rows);
            }
            case "revenue" -> {
                List<Payment> paid = paymentRepo.findByPaymentStatusOrderByCreatedAtDesc(Payment.Status.PAID);
                Map<String, BigDecimal> byMethod = new LinkedHashMap<>();
                for (Payment p : paid) {
                    byMethod.merge(p.getPaymentMethod().name(), p.getAmount(), BigDecimal::add);
                }
                List<List<String>> rows = byMethod.entrySet().stream()
                        .map(e -> List.of(e.getKey(), "INR " + e.getValue().toPlainString()))
                        .collect(Collectors.toList());
                BigDecimal grandTotal = paid.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                rows.add(List.of("TOTAL VERIFIED REVENUE", "INR " + grandTotal.toPlainString()));
                yield new ReportPayload("Revenue Summary Report", List.of("Payment Channel", "Total Collected"), rows);
            }
            case "payment" -> {
                List<Payment> all = paymentRepo.findAllByOrderByCreatedAtDesc();
                List<List<String>> rows = all.stream().map(p -> List.of(
                        p.getReceiptNumber(),
                        p.getMember().getFullName(),
                        p.getPlan() != null ? p.getPlan().getName() : "General",
                        p.getPaymentMethod().name(),
                        "INR " + p.getAmount().toPlainString(),
                        p.getPaymentStatus().name()
                )).toList();
                yield new ReportPayload("Payment Transactions Report",
                        List.of("Receipt #", "Member", "Plan", "Method", "Amount", "Status"), rows);
            }
            case "new-member" -> {
                List<Member> joined = memberRepo.findByJoiningDateBetweenOrderByJoiningDateDesc(monthStart, monthEnd);
                List<List<String>> rows = joined.stream().map(m -> List.of(
                        m.getFullName(),
                        m.getPhone(),
                        m.getEmail(),
                        m.getJoiningDate().toString(),
                        m.getAddress() != null ? m.getAddress() : "—"
                )).toList();
                yield new ReportPayload("New Members Report (" + ym + ")",
                        List.of("Full Name", "Phone", "Email", "Joining Date", "Address"), rows);
            }
            default -> throw new ApiException(HttpStatus.BAD_REQUEST, "Unknown report type: " + type);
        };
    }

    public byte[] exportPdf(String type, String monthStr, String dateStr) {
        ReportPayload payload = buildReport(type, monthStr, dateStr);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate());
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(249, 115, 22));
            Font subFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.GRAY);
            doc.add(new Paragraph("FITZONE GYM MANAGEMENT SYSTEM", titleFont));
            doc.add(new Paragraph(payload.title() + " • Generated " + LocalDate.now(), subFont));
            doc.add(new Paragraph(" "));

            PdfPTable table = new PdfPTable(payload.columns().size());
            table.setWidthPercentage(100);

            Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);
            for (String col : payload.columns()) {
                PdfPCell cell = new PdfPCell(new Phrase(col, headerFont));
                cell.setBackgroundColor(new Color(24, 24, 27));
                cell.setPadding(7);
                table.addCell(cell);
            }

            Font cellFont = FontFactory.getFont(FontFactory.HELVETICA, 9, Color.DARK_GRAY);
            for (List<String> row : payload.rows()) {
                for (String val : row) {
                    PdfPCell cell = new PdfPCell(new Phrase(val != null ? val : "", cellFont));
                    cell.setPadding(6);
                    table.addCell(cell);
                }
            }
            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to generate PDF: " + e.getMessage());
        }
    }

    public byte[] exportExcel(String type, String monthStr, String dateStr) {
        ReportPayload payload = buildReport(type, monthStr, dateStr);
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("FITZONE Report");
            CellStyle headerStyle = workbook.createCellStyle();
            org.apache.poi.ss.usermodel.Font font = workbook.createFont();
            font.setBold(true);
            headerStyle.setFont(font);

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < payload.columns().size(); i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(payload.columns().get(i));
                cell.setCellStyle(headerStyle);
            }

            for (int r = 0; r < payload.rows().size(); r++) {
                Row dataRow = sheet.createRow(r + 1);
                List<String> rowVals = payload.rows().get(r);
                for (int c = 0; c < rowVals.size(); c++) {
                    dataRow.createCell(c).setCellValue(rowVals.get(c));
                }
            }

            for (int i = 0; i < payload.columns().size(); i++) {
                sheet.autoSizeColumn(i);
            }
            workbook.write(out);
            return out.toByteArray();
        } catch (Exception e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to generate Excel: " + e.getMessage());
        }
    }
}
