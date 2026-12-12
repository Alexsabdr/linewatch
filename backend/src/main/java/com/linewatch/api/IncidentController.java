package com.linewatch.api;

import com.linewatch.incident.IncidentFilter;
import com.linewatch.incident.IncidentKind;
import com.linewatch.incident.IncidentRepository;
import com.linewatch.incident.IncidentService;
import com.linewatch.incident.IncidentStatus;
import com.linewatch.incident.IncidentStatsService;
import com.linewatch.incident.Severity;
import com.linewatch.telemetry.MetricType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@RequestMapping("/api/incidents")
public class IncidentController {

    private final IncidentRepository repository;
    private final IncidentService service;
    private final IncidentStatsService stats;

    public IncidentController(IncidentRepository repository, IncidentService service,
                              IncidentStatsService stats) {
        this.stats = stats;
        this.repository = repository;
        this.service = service;
    }

    @GetMapping
    public PageView<IncidentView> list(
            @RequestParam(required = false) Set<IncidentStatus> status,
            @RequestParam(required = false) Set<Severity> severity,
            @RequestParam(required = false) String unitId,
            @RequestParam(required = false) MetricType metric,
            @RequestParam(required = false) IncidentKind kind,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) @Size(max = 100) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "100") @Min(1) @Max(1000) int size) {
        var filter = new IncidentFilter(status, severity, unitId, metric, kind, from, to, q);
        var pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
        return PageView.of(repository.findAll(filter.toSpecification(), pageable), IncidentView::of);
    }

    @GetMapping("/stats")
    public IncidentStatsService.IncidentStats stats() {
        return stats.lastDay();
    }

    @GetMapping("/{id}")
    public IncidentView get(@PathVariable Long id) {
        return IncidentView.of(service.get(id));
    }

    @PostMapping("/{id}/acknowledge")
    public IncidentView acknowledge(@PathVariable Long id, @RequestBody @Valid AcknowledgeRequest request) {
        return IncidentView.of(service.acknowledge(id, request.operator()));
    }

    @PostMapping("/{id}/resolve")
    public IncidentView resolve(@PathVariable Long id) {
        return IncidentView.of(service.resolve(id));
    }

    public record AcknowledgeRequest(@NotBlank @Size(max = 100) String operator) {
    }
}
