package com.example.apimonitor.check;

import com.example.apimonitor.common.ApiException;
import com.example.apimonitor.common.TimeRange;
import com.example.apimonitor.incident.Incident;
import com.example.apimonitor.incident.IncidentRepository;
import com.example.apimonitor.incident.IncidentRules;
import com.example.apimonitor.monitor.Monitor;
import com.example.apimonitor.monitor.MonitorService;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CheckService {

    public static final int DEFAULT_LIMIT = 100;
    public static final int MAX_LIMIT = 500;

    private final MonitorService monitors;
    private final CheckResultRepository checks;
    private final IncidentRepository incidents;
    private final CheckSimulator simulator;
    private final Clock clock;

    public CheckService(MonitorService monitors, CheckResultRepository checks, IncidentRepository incidents,
            CheckSimulator simulator, Clock clock) {
        this.monitors = monitors;
        this.checks = checks;
        this.incidents = incidents;
        this.simulator = simulator;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<CheckResultDto> list(UUID monitorId, String range, int limit) {
        TimeRange timeRange = TimeRange.parse(range);
        if (limit < 1 || limit > MAX_LIMIT) {
            throw ApiException.invalidParameters("limit must be between 1 and " + MAX_LIMIT + ".");
        }
        monitors.requireActive(monitorId);
        Instant now = Instant.now(clock);
        return checks.findInRange(monitorId, now.minus(timeRange.duration()), now, PageRequest.of(0, limit))
                .stream().map(CheckResultDto::from).toList();
    }

    /** Records one SIMULATED check and opens/resolves the incident accordingly (P1: disabled -> 409). */
    @Transactional
    public CheckResultDto simulate(UUID monitorId) {
        Monitor monitor = monitors.requireActive(monitorId);
        if (!monitor.isEnabled()) {
            throw ApiException.conflict("The monitor is disabled: enable it to run a check.");
        }
        Instant now = Instant.now(clock).truncatedTo(ChronoUnit.MILLIS);
        CheckResult result = checks.save(simulator.simulate(monitor, now));

        Incident open = incidents.findFirstByMonitorIdAndResolvedAtIsNull(monitorId).orElse(null);
        Incident changed = IncidentRules.apply(monitor, result, open);
        if (changed != null) {
            incidents.save(changed);
        }
        return CheckResultDto.from(result);
    }
}
