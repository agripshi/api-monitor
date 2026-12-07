package com.example.apimonitor.monitor;

/**
 * Body of PATCH /monitors/{id}. A null component means "not provided" (field left unchanged);
 * `mode` is intentionally absent: unknown properties are rejected with 400.
 */
public record MonitorUpdateRequest(
        String name,
        String description,
        String targetUrl,
        Boolean enabled,
        Integer degradedThresholdMs,
        Integer timeoutMs,
        Integer intervalSeconds) {}
