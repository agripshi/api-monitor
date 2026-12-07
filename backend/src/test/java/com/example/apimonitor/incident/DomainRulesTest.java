package com.example.apimonitor.incident;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckSource;
import com.example.apimonitor.check.CheckStatus;
import com.example.apimonitor.check.ErrorCode;
import com.example.apimonitor.monitor.Monitor;
import com.example.apimonitor.monitor.MonitorStatus;
import com.example.apimonitor.monitor.StatusRules;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class DomainRulesTest {

    private static final Instant NOW = Instant.parse("2026-10-30T12:00:00Z");

    private static Monitor monitor() {
        Monitor m = new Monitor(UUID.randomUUID(), NOW);
        m.setIntervalSeconds(300);
        m.setTimeoutMs(3000);
        return m;
    }

    private static CheckResult check(Monitor m, Instant at, CheckStatus status, Integer http, ErrorCode error) {
        return new CheckResult(UUID.randomUUID(), m.getId(), at, status, status == CheckStatus.DOWN ? null : 100,
                http, error, CheckSource.SIMULATED);
    }

    @Test
    void opensOneIncidentOnTransitionAndKeepsItWhileDown() {
        Monitor m = monitor();
        Incident opened = IncidentRules.apply(m, check(m, NOW, CheckStatus.DOWN, null, ErrorCode.TIMEOUT), null);

        assertThat(opened).isNotNull();
        assertThat(opened.getCause()).isEqualTo("Simulated timeout after 3000 ms");
        assertThat(IncidentRules.apply(m, check(m, NOW.plusSeconds(60), CheckStatus.DOWN, null, ErrorCode.TIMEOUT), opened))
                .isNull();
    }

    @Test
    void resolvesOnFirstNonDownCheck() {
        Monitor m = monitor();
        Incident open = IncidentRules.open(m, check(m, NOW, CheckStatus.DOWN, 503, ErrorCode.HTTP_ERROR));
        Instant recovery = NOW.plusSeconds(300);

        Incident resolved = IncidentRules.apply(m, check(m, recovery, CheckStatus.DEGRADED, 200, null), open);

        assertThat(resolved.getResolvedAt()).isEqualTo(recovery);
    }

    @Test
    void clientErrorsAreWarningsOthersCritical() {
        Monitor m = monitor();
        assertThat(IncidentRules.severityFor(check(m, NOW, CheckStatus.DOWN, 429, ErrorCode.HTTP_ERROR)))
                .isEqualTo(IncidentSeverity.WARNING);
        assertThat(IncidentRules.severityFor(check(m, NOW, CheckStatus.DOWN, 503, ErrorCode.HTTP_ERROR)))
                .isEqualTo(IncidentSeverity.CRITICAL);
        assertThat(IncidentRules.severityFor(check(m, NOW, CheckStatus.DOWN, null, ErrorCode.TIMEOUT)))
                .isEqualTo(IncidentSeverity.CRITICAL);
    }

    @Test
    void statusIsUnknownWhenNeverCheckedOrStale() {
        Monitor m = monitor();
        assertThat(StatusRules.currentStatus(m, null, NOW)).isEqualTo(MonitorStatus.UNKNOWN);
        // 3 x 300 s = 900 s: exactly on the limit is still fresh, one second more is stale
        assertThat(StatusRules.currentStatus(m, check(m, NOW.minusSeconds(900), CheckStatus.UP, 200, null), NOW))
                .isEqualTo(MonitorStatus.UP);
        assertThat(StatusRules.currentStatus(m, check(m, NOW.minusSeconds(901), CheckStatus.UP, 200, null), NOW))
                .isEqualTo(MonitorStatus.UNKNOWN);
    }
}
