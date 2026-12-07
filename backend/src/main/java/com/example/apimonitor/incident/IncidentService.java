package com.example.apimonitor.incident;

import com.example.apimonitor.common.ApiException;
import com.example.apimonitor.common.PageResponse;
import com.example.apimonitor.common.Paging;
import com.example.apimonitor.monitor.Monitor;
import com.example.apimonitor.monitor.MonitorRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class IncidentService {

    private final IncidentRepository incidents;
    private final MonitorRepository monitors;

    public IncidentService(IncidentRepository incidents, MonitorRepository monitors) {
        this.incidents = incidents;
        this.monitors = monitors;
    }

    @Transactional(readOnly = true)
    public PageResponse<IncidentDto> list(int page, int size, String status, UUID monitorId, String sort) {
        Paging.validate(page, size);
        IncidentStatus statusFilter = parseStatus(status);
        Sort.Direction direction = parseSort(sort);

        // Specifications avoid nullable parameters in JPQL, which PostgreSQL cannot type.
        Specification<Incident> spec = Specification.where(null);
        if (statusFilter != null) {
            spec = spec.and((root, q, cb) -> statusFilter == IncidentStatus.OPEN
                    ? cb.isNull(root.get("resolvedAt"))
                    : cb.isNotNull(root.get("resolvedAt")));
        }
        if (monitorId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("monitorId"), monitorId));
        }

        Sort order = Sort.by(new Sort.Order(direction, "openedAt"), Sort.Order.asc("id"));
        Page<Incident> result = incidents.findAll(spec, PageRequest.of(page, size, order));
        Map<UUID, String> names = monitorNames(result.getContent());

        List<IncidentDto> items = result.getContent().stream()
                .map(i -> IncidentDto.from(i, names.getOrDefault(i.getMonitorId(), "Unknown monitor"), true))
                .toList();
        return PageResponse.of(items, page, size, result.getTotalElements());
    }

    private Map<UUID, String> monitorNames(List<Incident> list) {
        Map<UUID, String> names = new HashMap<>();
        if (list.isEmpty()) {
            return names;
        }
        for (Monitor m : monitors.findAllById(list.stream().map(Incident::getMonitorId).distinct().toList())) {
            names.put(m.getId(), m.getName());
        }
        return names;
    }

    private static IncidentStatus parseStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            return IncidentStatus.valueOf(raw.trim());
        } catch (IllegalArgumentException e) {
            throw ApiException.invalidParameters("status must be one of: OPEN, RESOLVED.");
        }
    }

    private static Sort.Direction parseSort(String raw) {
        if (raw == null || "openedAt,desc".equals(raw)) {
            return Sort.Direction.DESC;
        }
        if ("openedAt,asc".equals(raw)) {
            return Sort.Direction.ASC;
        }
        throw ApiException.invalidParameters("sort must be openedAt,desc or openedAt,asc.");
    }
}
