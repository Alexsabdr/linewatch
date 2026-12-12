package com.linewatch.incident;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.linewatch.telemetry.MetricType;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class IncidentTest {

    private static final Instant T0 = Instant.parse("2026-12-01T10:00:00Z");

    @Test
    void goesThroughTheFullLifecycle() {
        Incident incident = newIncident(Severity.WARNING);
        incident.acknowledge("Иванов", T0.plusSeconds(30));
        incident.resolve(T0.plusSeconds(90));

        assertThat(incident.getStatus()).isEqualTo(IncidentStatus.RESOLVED);
        assertThat(incident.getAcknowledgedBy()).isEqualTo("Иванов");
        assertThat(incident.getResolvedAt()).isEqualTo(T0.plusSeconds(90));
        assertThat(incident.isActive()).isFalse();
    }

    @Test
    void cannotAcknowledgeTwice() {
        Incident incident = newIncident(Severity.WARNING);
        incident.acknowledge("Иванов", T0);
        assertThatThrownBy(() -> incident.acknowledge("Петров", T0))
                .isInstanceOf(IllegalIncidentTransitionException.class);
    }

    @Test
    void cannotResolveTwice() {
        Incident incident = newIncident(Severity.WARNING);
        incident.resolve(T0);
        assertThatThrownBy(() -> incident.resolve(T0)).isInstanceOf(IllegalIncidentTransitionException.class);
    }

    @Test
    void escalatesOnlyUpwards() {
        Incident incident = newIncident(Severity.WARNING);
        assertThat(incident.escalate(Severity.WARNING, 215, "same")).isFalse();
        assertThat(incident.escalate(Severity.CRITICAL, 235, "worse")).isTrue();
        assertThat(incident.getSeverity()).isEqualTo(Severity.CRITICAL);
        assertThat(incident.getTriggerValue()).isEqualTo(235);
        assertThat(incident.escalate(Severity.WARNING, 212, "better")).isFalse();
        assertThat(incident.getSeverity()).isEqualTo(Severity.CRITICAL);
    }

    @Test
    void resolvedIncidentIsNotEscalated() {
        Incident incident = newIncident(Severity.WARNING);
        incident.resolve(T0);
        assertThat(incident.escalate(Severity.CRITICAL, 240, "late")).isFalse();
    }

    private static Incident newIncident(Severity severity) {
        return new Incident("press-1", MetricType.PRESSURE, IncidentKind.THRESHOLD, severity, "msg", 212, T0);
    }
}
