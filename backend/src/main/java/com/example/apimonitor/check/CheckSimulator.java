package com.example.apimonitor.check;

import com.example.apimonitor.monitor.Monitor;
import java.time.Instant;
import java.util.UUID;
import java.util.random.RandomGenerator;
import org.springframework.stereotype.Component;

/**
 * Produces SIMULATED check results. It never performs an HTTP request: `targetUrl` is only
 * display metadata (spec §9). Randomness is injected so tests can make it deterministic.
 */
@Component
public class CheckSimulator {

    private static final int[] ERROR_CODES = {500, 502, 503, 429, 404};

    private final RandomGenerator random;

    public CheckSimulator(RandomGenerator random) {
        this.random = random;
    }

    public CheckResult simulate(Monitor monitor, Instant checkedAt) {
        double roll = random.nextDouble();
        UUID id = UUID.randomUUID();

        if (roll < 0.05) { // timeout: no latency, no HTTP code
            return new CheckResult(id, monitor.getId(), checkedAt, CheckStatus.DOWN, null, null,
                    ErrorCode.TIMEOUT, CheckSource.SIMULATED);
        }
        if (roll < 0.10) { // HTTP error: a response arrived, but with an error code
            int code = ERROR_CODES[random.nextInt(ERROR_CODES.length)];
            int latency = (int) (monitor.getDegradedThresholdMs() * (0.2 + random.nextDouble() * 0.5));
            return new CheckResult(id, monitor.getId(), checkedAt, CheckStatus.DOWN, latency, code,
                    ErrorCode.HTTP_ERROR, CheckSource.SIMULATED);
        }

        boolean slow = roll < 0.25;
        double factor = slow ? 1.05 + random.nextDouble() * 0.5 : 0.1 + random.nextDouble() * 0.7;
        int latency = Math.min(monitor.getTimeoutMs(), (int) Math.round(monitor.getDegradedThresholdMs() * factor));
        CheckStatus status = latency > monitor.getDegradedThresholdMs() ? CheckStatus.DEGRADED : CheckStatus.UP;
        return new CheckResult(id, monitor.getId(), checkedAt, status, latency, 200, null, CheckSource.SIMULATED);
    }
}
