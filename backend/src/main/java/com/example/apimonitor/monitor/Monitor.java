package com.example.apimonitor.monitor;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Persistent monitor. Derived fields (currentStatus, lastCheckedAt…) are never stored here. */
@Entity
@Table(name = "monitors", schema = "public")
public class Monitor {

    @Id
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(length = 500)
    private String description;

    @Column(name = "target_url", nullable = false, length = 2048)
    private String targetUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private MonitorMode mode;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "degraded_threshold_ms", nullable = false)
    private int degradedThresholdMs;

    @Column(name = "timeout_ms", nullable = false)
    private int timeoutMs;

    @Column(name = "interval_seconds", nullable = false)
    private int intervalSeconds;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "archived_at")
    private Instant archivedAt;

    protected Monitor() {}

    public Monitor(UUID id, Instant now) {
        this.id = id;
        this.mode = MonitorMode.SIMULATED;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public boolean isActive() {
        return enabled && archivedAt == null;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getTargetUrl() { return targetUrl; }
    public void setTargetUrl(String targetUrl) { this.targetUrl = targetUrl; }
    public MonitorMode getMode() { return mode; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public int getDegradedThresholdMs() { return degradedThresholdMs; }
    public void setDegradedThresholdMs(int value) { this.degradedThresholdMs = value; }
    public int getTimeoutMs() { return timeoutMs; }
    public void setTimeoutMs(int timeoutMs) { this.timeoutMs = timeoutMs; }
    public int getIntervalSeconds() { return intervalSeconds; }
    public void setIntervalSeconds(int intervalSeconds) { this.intervalSeconds = intervalSeconds; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Instant getArchivedAt() { return archivedAt; }
    public void setArchivedAt(Instant archivedAt) { this.archivedAt = archivedAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
