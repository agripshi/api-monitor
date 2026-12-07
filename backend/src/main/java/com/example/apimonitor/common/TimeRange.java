package com.example.apimonitor.common;

import java.time.Duration;

/** Supported time windows (spec §5.4) with their trend bucket size. */
public enum TimeRange {
    LAST_24_HOURS("24h", Duration.ofHours(24), Duration.ofHours(1)),
    LAST_7_DAYS("7d", Duration.ofDays(7), Duration.ofDays(1));

    private final String value;
    private final Duration duration;
    private final Duration bucket;

    TimeRange(String value, Duration duration, Duration bucket) {
        this.value = value;
        this.duration = duration;
        this.bucket = bucket;
    }

    public String value() {
        return value;
    }

    public Duration duration() {
        return duration;
    }

    public Duration bucket() {
        return bucket;
    }

    public static TimeRange parse(String raw) {
        for (TimeRange range : values()) {
            if (range.value.equals(raw)) {
                return range;
            }
        }
        throw ApiException.invalidParameters("range must be one of: 24h, 7d.");
    }
}
