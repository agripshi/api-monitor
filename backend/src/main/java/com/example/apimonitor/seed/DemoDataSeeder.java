package com.example.apimonitor.seed;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckResultRepository;
import com.example.apimonitor.check.CheckSource;
import com.example.apimonitor.check.CheckStatus;
import com.example.apimonitor.check.ErrorCode;
import com.example.apimonitor.incident.Incident;
import com.example.apimonitor.incident.IncidentRepository;
import com.example.apimonitor.incident.IncidentRules;
import com.example.apimonitor.monitor.Monitor;
import com.example.apimonitor.monitor.MonitorRepository;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Loads the SIMULATED demo dataset (same 7 scenarios as the frontend mock) on an empty database.
 * Idempotent (does nothing when monitors already exist) and deterministic (seeded Random,
 * name-based UUIDs). `targetUrl` values are display-only: no request is ever made to them.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataSeeder.class);
    private static final long SEED = 20261030L;
    private static final Duration HISTORY = Duration.ofDays(7);
    private static final Duration DENSE_WINDOW = Duration.ofHours(24);

    /** Time window expressed in hours before "now": [fromHoursAgo, toHoursAgo). */
    private record Window(double fromHoursAgo, double toHoursAgo, ErrorCode errorCode, Integer httpStatusCode, Integer latencyMs) {
        boolean contains(long agoMs) {
            return agoMs < fromHoursAgo * 3_600_000 && agoMs >= toHoursAgo * 3_600_000;
        }
    }

    private record Blueprint(
            String name, String description, String targetUrl, int baseLatencyMs,
            int degradedThresholdMs, int timeoutMs, int intervalSeconds, boolean enabled, int stoppedHoursAgo,
            Window outage, Window slow) {}

    private static Blueprint bp(String name, String description, String host, int base, Window outage, Window slow) {
        return new Blueprint(name, description, "https://" + host + ".example.com/health", base, 800, 3000, 300, true, 0, outage, slow);
    }

    private static final List<Blueprint> BLUEPRINTS = List.of(
            bp("Payments API", "Demo payments gateway", "payments", 180,
                    new Window(99, 97, ErrorCode.HTTP_ERROR, 503, null), null),
            bp("Auth Service", "Token issuing and session validation", "auth", 120, null, null),
            bp("Search API", "Full-text product search", "search", 420,
                    null, new Window(3, 0, null, null, 1150)),
            bp("Orders API", "Order placement and tracking", "orders", 260,
                    new Window(2.5, 0, ErrorCode.TIMEOUT, null, null), null),
            bp("Notifications API", "Email and push notification fan-out", "notifications", 300,
                    new Window(20, 18, ErrorCode.HTTP_ERROR, 429, null), null),
            new Blueprint("Legacy Reports API", "Nightly reporting service (checks currently stale)",
                    "https://reports.example.com/health", 650, 1500, 5000, 600, true, 6, null, null),
            new Blueprint("Inventory API", "Paused monitor, excluded from dashboard totals",
                    "https://inventory.example.com/health", 200, 800, 3000, 300, false, 48, null, null));

    private final MonitorRepository monitors;
    private final CheckResultRepository checks;
    private final IncidentRepository incidents;
    private final Clock clock;

    public DemoDataSeeder(MonitorRepository monitors, CheckResultRepository checks,
            IncidentRepository incidents, Clock clock) {
        this.monitors = monitors;
        this.checks = checks;
        this.incidents = incidents;
        this.clock = clock;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (monitors.count() > 0) {
            log.info("Demo seed skipped: the database already contains monitors.");
            return;
        }
        Instant now = Instant.now(clock).truncatedTo(ChronoUnit.SECONDS);
        Random random = new Random(SEED);
        int totalChecks = 0;

        for (int index = 0; index < BLUEPRINTS.size(); index++) {
            Blueprint blueprint = BLUEPRINTS.get(index);
            Monitor monitor = buildMonitor(blueprint, index, now);
            monitors.save(monitor);

            List<CheckResult> history = buildChecks(monitor, blueprint, index, now, random);
            checks.saveAll(history);
            totalChecks += history.size();
            incidents.saveAll(deriveIncidents(monitor, history));
        }
        log.info("Demo seed loaded: {} SIMULATED monitors, {} checks.", BLUEPRINTS.size(), totalChecks);
    }

    private Monitor buildMonitor(Blueprint b, int index, Instant now) {
        Monitor m = new Monitor(nameUuid("monitor:" + b.name()), now);
        Instant createdAt = now.minus(Duration.ofDays(10)).plus(Duration.ofHours(index));
        m.setCreatedAt(createdAt);
        m.setUpdatedAt(createdAt);
        m.setName(b.name());
        m.setDescription(b.description());
        m.setTargetUrl(b.targetUrl());
        m.setEnabled(b.enabled());
        m.setDegradedThresholdMs(b.degradedThresholdMs());
        m.setTimeoutMs(b.timeoutMs());
        m.setIntervalSeconds(b.intervalSeconds());
        return m;
    }

    /** Newest first: dense (monitor interval) in the last 24h, hourly for older history. */
    private List<CheckResult> buildChecks(Monitor monitor, Blueprint b, int index, Instant now, Random random) {
        List<CheckResult> result = new ArrayList<>();
        long intervalMs = b.intervalSeconds() * 1000L;
        long agoMs = b.stoppedHoursAgo() * 3_600_000L + 20_000L + index * 37_000L;

        while (agoMs <= HISTORY.toMillis()) {
            Instant at = now.minusMillis(agoMs);
            result.add(simulate(monitor, b, agoMs, at, random));
            agoMs += agoMs < DENSE_WINDOW.toMillis() ? intervalMs : 3_600_000L;
        }
        return result;
    }

    private CheckResult simulate(Monitor monitor, Blueprint b, long agoMs, Instant at, Random random) {
        UUID id = nameUuid("check:" + monitor.getId() + ":" + at.getEpochSecond());
        if (b.outage() != null && b.outage().contains(agoMs)) {
            boolean timeout = b.outage().errorCode() == ErrorCode.TIMEOUT;
            Integer latency = timeout ? null : (int) Math.round(b.baseLatencyMs() * (0.6 + random.nextDouble() * 0.3));
            return new CheckResult(id, monitor.getId(), at, CheckStatus.DOWN, latency,
                    timeout ? null : b.outage().httpStatusCode(), b.outage().errorCode(), CheckSource.SIMULATED);
        }

        int latency;
        if (b.slow() != null && b.slow().contains(agoMs)) {
            latency = (int) Math.round(b.slow().latencyMs() * (0.9 + random.nextDouble() * 0.2));
        } else {
            latency = (int) Math.round(b.baseLatencyMs() * (0.75 + random.nextDouble() * 0.5));
            // Rare spike in older history only, so the current status stays stable.
            if (agoMs > 3_600_000L && random.nextDouble() < 0.02) {
                latency = (int) Math.round(b.degradedThresholdMs() * (1.05 + random.nextDouble() * 0.4));
            }
        }
        CheckStatus status = latency > b.degradedThresholdMs() ? CheckStatus.DEGRADED : CheckStatus.UP;
        return new CheckResult(id, monitor.getId(), at, status, latency, 200, null, CheckSource.SIMULATED);
    }

    private List<Incident> deriveIncidents(Monitor monitor, List<CheckResult> newestFirst) {
        List<Incident> derived = new ArrayList<>();
        Incident open = null;
        for (int i = newestFirst.size() - 1; i >= 0; i--) { // chronological order
            Incident changed = IncidentRules.apply(monitor, newestFirst.get(i), open);
            if (changed != null) {
                if (open == null) {
                    derived.add(changed);
                    open = changed;
                } else {
                    open = null;
                }
            }
        }
        return derived;
    }

    private static UUID nameUuid(String name) {
        return UUID.nameUUIDFromBytes(name.getBytes(StandardCharsets.UTF_8));
    }
}
