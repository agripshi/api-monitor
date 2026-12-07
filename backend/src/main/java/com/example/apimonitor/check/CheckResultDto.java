package com.example.apimonitor.check;

import java.time.Instant;
import java.util.UUID;

public record CheckResultDto(
        UUID id,
        UUID monitorId,
        Instant checkedAt,
        CheckStatus status,
        Integer responseTimeMs,
        Integer httpStatusCode,
        ErrorCode errorCode,
        CheckSource source) {

    public static CheckResultDto from(CheckResult c) {
        return new CheckResultDto(c.getId(), c.getMonitorId(), c.getCheckedAt(), c.getStatus(),
                c.getResponseTimeMs(), c.getHttpStatusCode(), c.getErrorCode(), c.getSource());
    }
}
