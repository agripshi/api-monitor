package com.example.apimonitor.check;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "check_results", schema = "public")
public class CheckResult {

    @Id
    private UUID id;

    // Plain column instead of a @ManyToOne: avoids lazy loading and N+1 queries.
    @Column(name = "monitor_id", nullable = false)
    private UUID monitorId;

    @Column(name = "checked_at", nullable = false)
    private Instant checkedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private CheckStatus status;

    @Column(name = "response_time_ms")
    private Integer responseTimeMs;

    @Column(name = "http_status_code")
    private Integer httpStatusCode;

    @Enumerated(EnumType.STRING)
    @Column(name = "error_code", length = 30)
    private ErrorCode errorCode;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private CheckSource source;

    protected CheckResult() {}

    public CheckResult(UUID id, UUID monitorId, Instant checkedAt, CheckStatus status, Integer responseTimeMs,
            Integer httpStatusCode, ErrorCode errorCode, CheckSource source) {
        this.id = id;
        this.monitorId = monitorId;
        this.checkedAt = checkedAt;
        this.status = status;
        this.responseTimeMs = responseTimeMs;
        this.httpStatusCode = httpStatusCode;
        this.errorCode = errorCode;
        this.source = source;
    }

    public UUID getId() { return id; }
    public UUID getMonitorId() { return monitorId; }
    public Instant getCheckedAt() { return checkedAt; }
    public CheckStatus getStatus() { return status; }
    public Integer getResponseTimeMs() { return responseTimeMs; }
    public Integer getHttpStatusCode() { return httpStatusCode; }
    public ErrorCode getErrorCode() { return errorCode; }
    public CheckSource getSource() { return source; }
}
