package com.linewatch.stream;

import com.linewatch.api.IncidentView;
import com.linewatch.incident.IncidentChangedEvent.Change;
import com.linewatch.line.LineSnapshot;

/** Messages of the live stream. The {@code type} field lets the client dispatch them. */
public sealed interface StreamMessage {

    String type();

    record Snapshot(LineSnapshot snapshot) implements StreamMessage {
        @Override
        public String type() {
            return "snapshot";
        }
    }

    record IncidentChanged(Change change, IncidentView incident) implements StreamMessage {
        @Override
        public String type() {
            return "incident";
        }
    }
}
