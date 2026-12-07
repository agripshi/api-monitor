package com.example.apimonitor.monitor;

/** Body of POST /monitors. Optional fields fall back to the documented defaults. */
public record MonitorCreateRequest(
        String name,
        String description,
        String targetUrl,
        String mode,
        Boolean enabled,
        Integer degradedThresholdMs,
        Integer timeoutMs,
        Integer intervalSeconds) {}
