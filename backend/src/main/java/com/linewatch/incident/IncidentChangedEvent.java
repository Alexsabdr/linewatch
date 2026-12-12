package com.linewatch.incident;

/** Published after an incident is created or changed, so the live stream can notify the screens. */
public record IncidentChangedEvent(Incident incident, Change change) {

    public enum Change { OPENED, ESCALATED, ACKNOWLEDGED, RESOLVED }
}
