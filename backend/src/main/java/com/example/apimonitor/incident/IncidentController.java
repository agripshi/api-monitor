package com.example.apimonitor.incident;

import com.example.apimonitor.common.PageResponse;
import com.example.apimonitor.common.Paging;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/incidents")
public class IncidentController {

    private final IncidentService service;

    public IncidentController(IncidentService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<IncidentDto> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "" + Paging.DEFAULT_SIZE) int size,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) UUID monitorId,
            @RequestParam(required = false) String sort) {
        return service.list(page, size, status, monitorId, sort);
    }
}
