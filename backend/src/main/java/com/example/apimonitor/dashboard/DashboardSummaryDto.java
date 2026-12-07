package com.example.apimonitor.dashboard;

import com.example.apimonitor.incident.IncidentDto;
import java.time.Instant;
import java.util.List;

public record DashboardSummaryDto(
        String range,
        Instant generatedAt,
        String dataMode,
        Kpis kpis,
        List<TrendPoint> trend,
        List<IncidentDto> recentIncidents) {

    public record Kpis(
            int totalMonitors,
            int upCount,
            int degradedCount,
            int downCount,
            int unknownCount,
            Double availabilityPercent,
            Double errorRatePercent,
            Double avgResponseTimeMs,
            Integer p95ResponseTimeMs) {}

    public record TrendPoint(
            Instant timestamp, Double avgResponseTimeMs, Integer p95ResponseTimeMs, int checkCount, int downCount) {}
}
