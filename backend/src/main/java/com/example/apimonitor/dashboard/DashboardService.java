package com.example.apimonitor.dashboard;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckResultRepository;
import com.example.apimonitor.common.TimeRange;
import com.example.apimonitor.dashboard.DashboardSummaryDto.Kpis;
import com.example.apimonitor.dashboard.DashboardSummaryDto.TrendPoint;
import com.example.apimonitor.incident.Incident;
import com.example.apimonitor.incident.IncidentDto;
import com.example.apimonitor.incident.IncidentRepository;
import com.example.apimonitor.monitor.Monitor;
import com.example.apimonitor.monitor.MonitorRepository;
import com.example.apimonitor.monitor.MonitorStatus;
import com.example.apimonitor.monitor.StatusRules;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private static final int RECENT_INCIDENTS_LIMIT = 5;

    private final MonitorRepository monitors;
    private final CheckResultRepository checks;
    private final IncidentRepository incidents;
    private final Clock clock;

    public DashboardService(
            MonitorRepository monitors, CheckResultRepository checks, IncidentRepository incidents, Clock clock) {
        this.monitors = monitors;
        this.checks = checks;
        this.incidents = incidents;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto summary(String rawRange) {
        TimeRange range = TimeRange.parse(rawRange);
        Instant now = Instant.now(clock);
        Instant from = now.minus(range.duration());

        // Only active (enabled and not archived) monitors count towards the dashboard.
        List<Monitor> active = monitors.findByArchivedAtIsNull().stream().filter(Monitor::isActive).toList();
        Map<UUID, Monitor> byId = new HashMap<>();
        active.forEach(m -> byId.put(m.getId(), m));

        List<CheckResult> inRange = active.isEmpty()
                ? List.of()
                : checks.findAllInRange(byId.keySet(), from, now);

        return new DashboardSummaryDto(
                range.value(),
                now,
                "SIMULATED",
                kpis(active, inRange, now),
                trend(inRange, range, now),
                recentIncidents(byId, from));
    }

    private Kpis kpis(List<Monitor> active, List<CheckResult> inRange, Instant now) {
        Map<UUID, CheckResult> latest = new HashMap<>();
        if (!active.isEmpty()) {
            for (CheckResult c : checks.findLatestPerMonitor(active.stream().map(Monitor::getId).toList())) {
                latest.merge(c.getMonitorId(), c, (a, b) -> a.getId().compareTo(b.getId()) <= 0 ? a : b);
            }
        }
        Map<MonitorStatus, Integer> counts = new HashMap<>();
        for (Monitor m : active) {
            counts.merge(StatusRules.currentStatus(m, latest.get(m.getId()), now), 1, Integer::sum);
        }
        CheckMetrics metrics = CheckMetrics.of(inRange);
        return new Kpis(
                active.size(),
                counts.getOrDefault(MonitorStatus.UP, 0),
                counts.getOrDefault(MonitorStatus.DEGRADED, 0),
                counts.getOrDefault(MonitorStatus.DOWN, 0),
                counts.getOrDefault(MonitorStatus.UNKNOWN, 0),
                metrics.availabilityPercent(),
                metrics.errorRatePercent(),
                metrics.avgResponseTimeMs(),
                metrics.p95ResponseTimeMs());
    }

    /** Hourly (24h) or daily (7d) UTC buckets; empty buckets keep null latency (no fake zeros). */
    private List<TrendPoint> trend(List<CheckResult> inRange, TimeRange range, Instant now) {
        long bucketMs = range.bucket().toMillis();
        long upper = now.toEpochMilli();
        long first = Math.floorDiv(upper - range.duration().toMillis(), bucketMs) * bucketMs;

        Map<Long, List<CheckResult>> buckets = new LinkedHashMap<>();
        for (long start = first; start < upper; start += bucketMs) {
            buckets.put(start, new ArrayList<>());
        }
        for (CheckResult c : inRange) {
            List<CheckResult> bucket = buckets.get(Math.floorDiv(c.getCheckedAt().toEpochMilli(), bucketMs) * bucketMs);
            if (bucket != null) {
                bucket.add(c);
            }
        }
        return buckets.entrySet().stream().map(e -> {
            CheckMetrics m = CheckMetrics.of(e.getValue());
            return new TrendPoint(Instant.ofEpochMilli(e.getKey()), m.avgResponseTimeMs(),
                    m.p95ResponseTimeMs(), m.checkCount(), m.downCount());
        }).toList();
    }

    /** Open incidents, or resolved inside the range, of active monitors; newest first, max 5, no cause. */
    private List<IncidentDto> recentIncidents(Map<UUID, Monitor> activeById, Instant from) {
        if (activeById.isEmpty()) {
            return List.of();
        }
        return incidents.findAll().stream()
                .filter(i -> activeById.containsKey(i.getMonitorId()))
                .filter(i -> i.isOpen() || !i.getResolvedAt().isBefore(from))
                .sorted(Comparator.comparing(Incident::getOpenedAt).reversed().thenComparing(Incident::getId))
                .limit(RECENT_INCIDENTS_LIMIT)
                .map(i -> IncidentDto.from(i, activeById.get(i.getMonitorId()).getName(), false))
                .toList();
    }
}
