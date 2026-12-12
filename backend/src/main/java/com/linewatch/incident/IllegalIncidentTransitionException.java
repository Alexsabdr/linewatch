package com.linewatch.incident;

public class IllegalIncidentTransitionException extends RuntimeException {

    public IllegalIncidentTransitionException(Long id, IncidentStatus from, IncidentStatus to) {
        super("Incident %d cannot move from %s to %s".formatted(id, from, to));
    }
}
