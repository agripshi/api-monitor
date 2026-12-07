package com.example.apimonitor.incident;

import java.time.Instant;
import java.util.UUID;

/** `cause` is null (and omitted from JSON) for dashboard summaries. */
@com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
public record IncidentDto(
        UUID id,
        UUID monitorId,
        String monitorName,
        String title,
        IncidentSeverity severity,
        IncidentStatus status,
        Instant openedAt,
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.ALWAYS)
        Instant resolvedAt,
        String cause) {

    public static IncidentDto from(Incident i, String monitorName, boolean includeCause) {
        return new IncidentDto(i.getId(), i.getMonitorId(), monitorName, i.getTitle(), i.getSeverity(),
                i.isOpen() ? IncidentStatus.OPEN : IncidentStatus.RESOLVED,
                i.getOpenedAt(), i.getResolvedAt(), includeCause ? i.getCause() : null);
    }
}
