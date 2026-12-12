package com.linewatch.incident;

/** Lifecycle of an incident: an operator acknowledges it, then it is resolved. */
public enum IncidentStatus {
    OPEN,
    ACKNOWLEDGED,
    RESOLVED
}
