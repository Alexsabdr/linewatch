package com.linewatch.telemetry;

import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Keeps the most recent readings of every channel in memory: the latest value for the live screen
 * and a short sliding window for charts and the anomaly detector. The database holds the full history.
 */
public class TelemetryBuffer {

    private final int windowSize;
    private final Map<ChannelKey, Deque<Reading>> windows = new ConcurrentHashMap<>();

    public TelemetryBuffer(int windowSize) {
        if (windowSize < 1) {
            throw new IllegalArgumentException("windowSize must be positive");
        }
        this.windowSize = windowSize;
    }

    public void add(Reading reading) {
        Deque<Reading> window = windows.computeIfAbsent(reading.channel(), k -> new ArrayDeque<>(windowSize));
        synchronized (window) {
            if (window.size() == windowSize) {
                window.removeFirst();
            }
            window.addLast(reading);
        }
    }

    public Optional<Reading> latest(ChannelKey channel) {
        Deque<Reading> window = windows.get(channel);
        if (window == null) {
            return Optional.empty();
        }
        synchronized (window) {
            return Optional.ofNullable(window.peekLast());
        }
    }

    /** Readings of the channel, oldest first. */
    public List<Reading> window(ChannelKey channel) {
        Deque<Reading> window = windows.get(channel);
        if (window == null) {
            return List.of();
        }
        synchronized (window) {
            return new ArrayList<>(window);
        }
    }

    public Optional<Instant> lastSeen(String unitId) {
        return windows.keySet().stream()
                .filter(key -> key.unitId().equals(unitId))
                .map(this::latest)
                .flatMap(Optional::stream)
                .map(Reading::recordedAt)
                .max(Instant::compareTo);
    }
}
