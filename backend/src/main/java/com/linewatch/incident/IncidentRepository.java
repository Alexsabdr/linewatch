package com.linewatch.incident;

import com.linewatch.telemetry.MetricType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface IncidentRepository extends JpaRepository<Incident, Long>, JpaSpecificationExecutor<Incident> {

    Optional<Incident> findFirstByUnitIdAndMetricAndKindAndStatusNot(
            String unitId, MetricType metric, IncidentKind kind, IncidentStatus status);

    List<Incident> findAllByStatusNot(IncidentStatus status);

    long countByStatus(IncidentStatus status);
}
