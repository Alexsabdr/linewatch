package com.linewatch.incident;

/** What raised an incident: a hard limit on a channel or the anomaly detector. */
public enum IncidentKind {
    THRESHOLD,
    ANOMALY
}
