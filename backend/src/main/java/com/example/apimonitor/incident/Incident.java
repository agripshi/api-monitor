package com.example.apimonitor.incident;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "incidents", schema = "public")
public class Incident {

    @Id
    private UUID id;

    @Column(name = "monitor_id", nullable = false)
    private UUID monitorId;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private IncidentSeverity severity;

    @Column(name = "opened_at", nullable = false)
    private Instant openedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Column(length = 500)
    private String cause;

    protected Incident() {}

    public Incident(UUID id, UUID monitorId, String title, IncidentSeverity severity, Instant openedAt, String cause) {
        this.id = id;
        this.monitorId = monitorId;
        this.title = title;
        this.severity = severity;
        this.openedAt = openedAt;
        this.cause = cause;
    }

    public boolean isOpen() {
        return resolvedAt == null;
    }

    public UUID getId() { return id; }
    public UUID getMonitorId() { return monitorId; }
    public String getTitle() { return title; }
    public IncidentSeverity getSeverity() { return severity; }
    public Instant getOpenedAt() { return openedAt; }
    public Instant getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }
    public String getCause() { return cause; }
}
