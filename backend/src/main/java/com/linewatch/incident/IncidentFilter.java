package com.linewatch.incident;

import com.linewatch.telemetry.MetricType;
import jakarta.persistence.criteria.Predicate;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.data.jpa.domain.Specification;

/** Journal filters; every field is optional and they are combined with AND. */
public record IncidentFilter(
        Set<IncidentStatus> statuses,
        Set<Severity> severities,
        String unitId,
        MetricType metric,
        IncidentKind kind,
        Instant from,
        Instant to,
        String query) {

    public Specification<Incident> toSpecification() {
        return (root, cq, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (statuses != null && !statuses.isEmpty()) {
                where.add(root.get("status").in(statuses));
            }
            if (severities != null && !severities.isEmpty()) {
                where.add(root.get("severity").in(severities));
            }
            if (unitId != null && !unitId.isBlank()) {
                where.add(cb.equal(root.get("unitId"), unitId));
            }
            if (metric != null) {
                where.add(cb.equal(root.get("metric"), metric));
            }
            if (kind != null) {
                where.add(cb.equal(root.get("kind"), kind));
            }
            if (from != null) {
                where.add(cb.greaterThanOrEqualTo(root.get("createdAt"), from));
            }
            if (to != null) {
                where.add(cb.lessThan(root.get("createdAt"), to));
            }
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.toLowerCase().replace("%", "\\%").replace("_", "\\_") + "%";
                where.add(cb.like(cb.lower(root.get("message")), pattern, '\\'));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }
}
