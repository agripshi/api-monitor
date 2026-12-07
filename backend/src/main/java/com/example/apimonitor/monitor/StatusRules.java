package com.example.apimonitor.monitor;

import com.example.apimonitor.check.CheckResult;
import java.time.Duration;
import java.time.Instant;

/** Pure rules for the derived status (spec §5.1). */
public final class StatusRules {

    private static final int STALE_FACTOR = 3;

    private StatusRules() {}

    /** UNKNOWN when never checked, or when the last check is older than 3 × interval. */
    public static MonitorStatus currentStatus(Monitor monitor, CheckResult latest, Instant now) {
        if (latest == null) {
            return MonitorStatus.UNKNOWN;
        }
        Duration age = Duration.between(latest.getCheckedAt(), now);
        if (age.compareTo(Duration.ofSeconds((long) STALE_FACTOR * monitor.getIntervalSeconds())) > 0) {
            return MonitorStatus.UNKNOWN;
        }
        return MonitorStatus.valueOf(latest.getStatus().name());
    }

    public static MonitorDto toDto(Monitor m, CheckResult latest, Instant now) {
        return new MonitorDto(
                m.getId(), m.getName(), m.getDescription(), m.getTargetUrl(), m.getMode(), m.isEnabled(),
                m.getDegradedThresholdMs(), m.getTimeoutMs(), m.getIntervalSeconds(),
                m.getCreatedAt(), m.getUpdatedAt(),
                currentStatus(m, latest, now),
                latest == null ? null : latest.getCheckedAt(),
                latest == null ? null : latest.getResponseTimeMs());
    }
}
