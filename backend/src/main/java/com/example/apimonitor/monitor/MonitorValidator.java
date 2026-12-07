package com.example.apimonitor.monitor;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Manual validation (instead of Bean Validation annotations) so that error messages stay
 * identical to the frontend ones (frontend/src/lib/validation.js) and PATCH can validate the
 * merged result while reporting only the fields the client actually changed.
 */
@Component
public class MonitorValidator {

    private static final Set<Integer> ALLOWED_INTERVALS = Set.of(60, 300, 600, 900);

    /** Normalised, fully merged monitor values. Null numbers mean "missing or not a number". */
    public record Values(
            String name, String description, String targetUrl, Boolean enabled,
            Integer degradedThresholdMs, Integer timeoutMs, Integer intervalSeconds) {}

    /** Returns errors keyed by field name, restricted to {@code reportedFields}. Empty map = valid. */
    public Map<String, String> validate(Values v, Set<String> reportedFields) {
        Map<String, String> errors = new LinkedHashMap<>();

        String name = v.name() == null ? "" : v.name().trim();
        if (name.length() < 3 || name.length() > 100) {
            errors.put("name", "Name must contain between 3 and 100 characters.");
        }

        String urlError = validateUrl(v.targetUrl());
        if (urlError != null) {
            errors.put("targetUrl", urlError);
        }

        if (v.degradedThresholdMs() == null || v.degradedThresholdMs() < 100 || v.degradedThresholdMs() > 10_000) {
            errors.put("degradedThresholdMs", "Degraded threshold must be a whole number between 100 and 10000.");
        }

        if (v.timeoutMs() == null || v.timeoutMs() < 500 || v.timeoutMs() > 15_000) {
            errors.put("timeoutMs", "Timeout must be a whole number between 500 and 15000.");
        } else if (v.degradedThresholdMs() != null && v.timeoutMs() < v.degradedThresholdMs()) {
            errors.put("timeoutMs", "Timeout must be greater than or equal to the degraded threshold.");
        }

        if (v.intervalSeconds() == null || !ALLOWED_INTERVALS.contains(v.intervalSeconds())) {
            errors.put("intervalSeconds", "Check interval must be one of: 60, 300, 600, 900 seconds.");
        }

        if (v.description() != null && v.description().trim().length() > 500) {
            errors.put("description", "Description must be at most 500 characters.");
        }

        if (v.enabled() == null) {
            errors.put("enabled", "Enabled must be true or false.");
        }

        errors.keySet().retainAll(reportedFields);
        return errors;
    }

    private String validateUrl(String raw) {
        String message = "Target URL must be an absolute HTTPS URL.";
        if (raw == null || raw.isBlank() || raw.trim().length() > 2048) {
            return message;
        }
        try {
            URI uri = new URI(raw.trim());
            if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
                return message;
            }
            if (uri.getRawUserInfo() != null) {
                return "Target URL must not contain credentials.";
            }
            return null;
        } catch (URISyntaxException e) {
            return message;
        }
    }
}
