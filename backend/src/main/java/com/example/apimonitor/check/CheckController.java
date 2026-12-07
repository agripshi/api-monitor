package com.example.apimonitor.check;

import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/monitors/{monitorId}/checks")
public class CheckController {

    private final CheckService service;

    public CheckController(CheckService service) {
        this.service = service;
    }

    @GetMapping
    public List<CheckResultDto> list(
            @PathVariable UUID monitorId,
            @RequestParam(defaultValue = "24h") String range,
            @RequestParam(defaultValue = "" + CheckService.DEFAULT_LIMIT) int limit) {
        return service.list(monitorId, range, limit);
    }

    @PostMapping("/simulate")
    public ResponseEntity<CheckResultDto> simulate(@PathVariable UUID monitorId) {
        CheckResultDto created = service.simulate(monitorId);
        return ResponseEntity.created(URI.create("/api/v1/monitors/" + monitorId + "/checks")).body(created);
    }
}
