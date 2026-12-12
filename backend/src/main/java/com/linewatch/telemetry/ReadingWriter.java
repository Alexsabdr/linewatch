package com.linewatch.telemetry;

import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Persists readings asynchronously. Sensors produce dozens of values per second, so inserting them
 * one by one in the request path would be wasteful: they are queued and flushed with JDBC batches.
 */
@Component
public class ReadingWriter {

    private static final Logger log = LoggerFactory.getLogger(ReadingWriter.class);
    private static final String INSERT =
            "INSERT INTO readings (unit_id, metric, reading, recorded_at) VALUES (?, ?, ?, ?)";

    private final JdbcTemplate jdbc;
    private final int batchSize;
    private final BlockingQueue<Reading> queue = new LinkedBlockingQueue<>(100_000);

    public ReadingWriter(JdbcTemplate jdbc, TelemetryProperties properties) {
        this.jdbc = jdbc;
        this.batchSize = properties.flushBatchSize();
    }

    public void enqueue(Reading reading) {
        if (!queue.offer(reading)) {
            log.warn("Reading queue is full, dropping a reading of {}", reading.channel());
        }
    }

    @Scheduled(fixedDelayString = "${linewatch.telemetry.flush-interval:1s}")
    public void flush() {
        List<Reading> batch = new ArrayList<>(batchSize);
        while (queue.drainTo(batch, batchSize) > 0) {
            write(batch);
            batch.clear();
        }
    }

    int pending() {
        return queue.size();
    }

    private void write(List<Reading> batch) {
        jdbc.batchUpdate(INSERT, batch, batch.size(), (ps, r) -> {
            ps.setString(1, r.unitId());
            ps.setString(2, r.metric().name());
            ps.setDouble(3, r.value());
            ps.setTimestamp(4, Timestamp.from(r.recordedAt()));
        });
    }
}
