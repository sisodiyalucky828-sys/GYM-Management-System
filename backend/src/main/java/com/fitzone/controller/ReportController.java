package com.fitzone.controller;

import com.fitzone.service.ReportExportService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/reports")
public class ReportController {
    private final ReportExportService reportService;

    public ReportController(ReportExportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/{type}")
    public Map<String, Object> preview(
            @PathVariable String type,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String date) {
        var payload = reportService.buildReport(type, month, date);
        return Map.of(
                "title", payload.title(),
                "columns", payload.columns(),
                "rows", payload.rows()
        );
    }

    @GetMapping("/{type}/export/pdf")
    public ResponseEntity<byte[]> exportPdf(
            @PathVariable String type,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String date) {
        byte[] bytes = reportService.exportPdf(type, month, date);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=fitzone-" + type + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(bytes);
    }

    @GetMapping("/{type}/export/excel")
    public ResponseEntity<byte[]> exportExcel(
            @PathVariable String type,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String date) {
        byte[] bytes = reportService.exportExcel(type, month, date);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=fitzone-" + type + ".xlsx")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(bytes);
    }
}
