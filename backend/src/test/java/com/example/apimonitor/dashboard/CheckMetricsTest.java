package com.example.apimonitor.dashboard;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckSource;
import com.example.apimonitor.check.CheckStatus;
import com.example.apimonitor.check.ErrorCode;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class CheckMetricsTest {

    private static CheckResult check(CheckStatus status, Integer latency) {
        return new CheckResult(UUID.randomUUID(), UUID.randomUUID(), Instant.EPOCH, status, latency,
                status == CheckStatus.DOWN ? 503 : 200, status == CheckStatus.DOWN ? ErrorCode.HTTP_ERROR : null,
                CheckSource.SIMULATED);
    }

    @Test
    void emptyInputGivesNullsNotZeros() {
        CheckMetrics m = CheckMetrics.of(List.of());
        assertThat(m.checkCount()).isZero();
        assertThat(m.availabilityPercent()).isNull();
        assertThat(m.errorRatePercent()).isNull();
        assertThat(m.avgResponseTimeMs()).isNull();
        assertThat(m.p95ResponseTimeMs()).isNull();
    }

    @Test
    void computesAvailabilityAndIgnoresDownLatency() {
        List<CheckResult> checks = List.of(
                check(CheckStatus.UP, 100), check(CheckStatus.UP, 200),
                check(CheckStatus.DEGRADED, 900), check(CheckStatus.DOWN, 50));
        CheckMetrics m = CheckMetrics.of(checks);

        assertThat(m.availabilityPercent()).isEqualTo(75.0);
        assertThat(m.errorRatePercent()).isEqualTo(25.0);
        assertThat(m.avgResponseTimeMs()).isEqualTo(400.0);
    }

    @Test
    void p95UsesNearestRank() {
        List<CheckResult> checks = new ArrayList<>();
        for (int i = 1; i <= 20; i++) {
            checks.add(check(CheckStatus.UP, i * 10));
        }
        // rank = ceil(0.95 * 20) = 19 -> 190 ms
        assertThat(CheckMetrics.of(checks).p95ResponseTimeMs()).isEqualTo(190);
    }
}
