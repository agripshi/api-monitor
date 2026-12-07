package com.example.apimonitor.monitor;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckResultRepository;
import com.example.apimonitor.common.ApiException;
import com.example.apimonitor.common.PageResponse;
import com.example.apimonitor.common.Paging;
import java.time.Clock;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MonitorService {

    private static final Set<String> ALL_FIELDS = Set.of(
            "name", "description", "targetUrl", "enabled", "degradedThresholdMs", "timeoutMs", "intervalSeconds");

    private final MonitorRepository monitors;
    private final CheckResultRepository checks;
    private final MonitorValidator validator;
    private final Clock clock;

    public MonitorService(
            MonitorRepository monitors, CheckResultRepository checks, MonitorValidator validator, Clock clock) {
        this.monitors = monitors;
        this.checks = checks;
        this.validator = validator;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public PageResponse<MonitorDto> list(int page, int size, String search, String status, Boolean enabled) {
        Paging.validate(page, size);
        MonitorStatus statusFilter = parseStatus(status);
        String needle = search == null ? "" : search.trim().toLowerCase(Locale.ROOT);
        Instant now = Instant.now(clock);

        List<Monitor> candidates = monitors.findByArchivedAtIsNull().stream()
                .filter(m -> enabled == null || m.isEnabled() == enabled)
                .filter(m -> needle.isEmpty()
                        || m.getName().toLowerCase(Locale.ROOT).contains(needle)
                        || m.getTargetUrl().toLowerCase(Locale.ROOT).contains(needle))
                .toList();

        // The status is derived, so it is filtered in memory after loading the latest check of each monitor.
        Map<UUID, CheckResult> latest = latestChecks(candidates);
        List<MonitorDto> matching = candidates.stream()
                .map(m -> StatusRules.toDto(m, latest.get(m.getId()), now))
                .filter(dto -> statusFilter == null || dto.currentStatus() == statusFilter)
                .sorted(Comparator.comparing(MonitorDto::name, String.CASE_INSENSITIVE_ORDER)
                        .thenComparing(MonitorDto::id))
                .toList();

        return PageResponse.slice(matching, page, size);
    }

    @Transactional(readOnly = true)
    public MonitorDto get(UUID id) {
        return toDto(requireActive(id));
    }

    @Transactional
    public MonitorDto create(MonitorCreateRequest req) {
        if (req.mode() != null && !MonitorMode.SIMULATED.name().equals(req.mode())) {
            throw ApiException.unprocessable("Only SIMULATED monitors are supported.");
        }
        MonitorValidator.Values values = new MonitorValidator.Values(
                req.name(), req.description(), req.targetUrl(),
                req.enabled() == null ? Boolean.TRUE : req.enabled(),
                req.degradedThresholdMs() == null ? Integer.valueOf(800) : req.degradedThresholdMs(),
                req.timeoutMs() == null ? Integer.valueOf(3000) : req.timeoutMs(),
                req.intervalSeconds() == null ? Integer.valueOf(300) : req.intervalSeconds());
        failIfInvalid(validator.validate(values, ALL_FIELDS));

        Monitor monitor = new Monitor(UUID.randomUUID(), now());
        apply(monitor, values);
        return toDto(monitors.save(monitor));
    }

    @Transactional
    public MonitorDto update(UUID id, MonitorUpdateRequest req) {
        Monitor monitor = requireActive(id);

        MonitorValidator.Values merged = new MonitorValidator.Values(
                pick(req.name(), monitor.getName()),
                pick(req.description(), monitor.getDescription()),
                pick(req.targetUrl(), monitor.getTargetUrl()),
                pick(req.enabled(), monitor.isEnabled()),
                pick(req.degradedThresholdMs(), monitor.getDegradedThresholdMs()),
                pick(req.timeoutMs(), monitor.getTimeoutMs()),
                pick(req.intervalSeconds(), monitor.getIntervalSeconds()));

        // Validate the merged result, but report only fields the client touched (plus timeout when
        // the threshold changed, because the two are cross-validated).
        Set<String> reported = new java.util.HashSet<>(changedFields(req));
        if (req.degradedThresholdMs() != null) {
            reported.add("timeoutMs");
        }
        failIfInvalid(validator.validate(merged, reported));

        apply(monitor, merged);
        monitor.setUpdatedAt(now());
        return toDto(monitor);
    }

    @Transactional
    public void archive(UUID id) {
        Monitor monitor = requireActive(id);
        Instant now = now();
        monitor.setArchivedAt(now);
        monitor.setUpdatedAt(now);
    }

    /** Active = not archived. Archived monitors behave as if they did not exist (404). */
    public Monitor requireActive(UUID id) {
        return monitors.findByIdAndArchivedAtIsNull(id)
                .orElseThrow(() -> ApiException.notFound("Monitor not found."));
    }

    private MonitorDto toDto(Monitor monitor) {
        CheckResult latest = latestChecks(List.of(monitor)).get(monitor.getId());
        return StatusRules.toDto(monitor, latest, Instant.now(clock));
    }

    /** One query for all monitors; on a timestamp tie the smallest id wins (stable). */
    private Map<UUID, CheckResult> latestChecks(List<Monitor> list) {
        Map<UUID, CheckResult> result = new HashMap<>();
        if (list.isEmpty()) {
            return result; // never run "IN ()" queries
        }
        for (CheckResult check : checks.findLatestPerMonitor(list.stream().map(Monitor::getId).toList())) {
            result.merge(check.getMonitorId(), check,
                    (a, b) -> a.getId().compareTo(b.getId()) <= 0 ? a : b);
        }
        return result;
    }

    private void apply(Monitor monitor, MonitorValidator.Values v) {
        monitor.setName(v.name().trim());
        String description = v.description() == null ? "" : v.description().trim();
        monitor.setDescription(description.isEmpty() ? null : description);
        monitor.setTargetUrl(v.targetUrl().trim());
        monitor.setEnabled(v.enabled());
        monitor.setDegradedThresholdMs(v.degradedThresholdMs());
        monitor.setTimeoutMs(v.timeoutMs());
        monitor.setIntervalSeconds(v.intervalSeconds());
    }

    private Set<String> changedFields(MonitorUpdateRequest req) {
        Set<String> fields = new java.util.HashSet<>();
        if (req.name() != null) fields.add("name");
        if (req.description() != null) fields.add("description");
        if (req.targetUrl() != null) fields.add("targetUrl");
        if (req.enabled() != null) fields.add("enabled");
        if (req.degradedThresholdMs() != null) fields.add("degradedThresholdMs");
        if (req.timeoutMs() != null) fields.add("timeoutMs");
        if (req.intervalSeconds() != null) fields.add("intervalSeconds");
        return fields;
    }

    private static <T> T pick(T provided, T current) {
        return provided != null ? provided : current;
    }

    private static void failIfInvalid(Map<String, String> errors) {
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
    }

    private static MonitorStatus parseStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return MonitorStatus.valueOf(raw.trim());
        } catch (IllegalArgumentException e) {
            throw ApiException.invalidParameters("status must be one of: UP, DEGRADED, DOWN, UNKNOWN.");
        }
    }

    private Instant now() {
        return Instant.now(clock).truncatedTo(ChronoUnit.MILLIS);
    }
}
