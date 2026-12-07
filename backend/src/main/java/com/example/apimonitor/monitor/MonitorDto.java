package com.example.apimonitor.monitor;

import java.time.Instant;
import java.util.UUID;

public record MonitorDto(
        UUID id,
        String name,
        String description,
        String targetUrl,
        MonitorMode mode,
        boolean enabled,
        int degradedThresholdMs,
        int timeoutMs,
        int intervalSeconds,
        Instant createdAt,
        Instant updatedAt,
        MonitorStatus currentStatus,
        Instant lastCheckedAt,
        Integer lastResponseTimeMs) {}
