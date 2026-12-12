package com.linewatch.telemetry;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Reads history straight from the readings table: plain JDBC is enough and avoids entity overhead. */
@Repository
public class ReadingHistoryRepository {

    private final JdbcTemplate jdbc;

    public ReadingHistoryRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Reading> find(ChannelKey channel, Instant from, Instant to, int limit) {
        return jdbc.query("""
                        SELECT reading, recorded_at FROM readings
                        WHERE unit_id = ? AND metric = ? AND recorded_at >= ? AND recorded_at < ?
                        ORDER BY recorded_at
                        LIMIT ?""",
                (rs, i) -> new Reading(channel.unitId(), channel.metric(), rs.getDouble("reading"),
                        rs.getTimestamp("recorded_at").toInstant()),
                channel.unitId(), channel.metric().name(), Timestamp.from(from), Timestamp.from(to), limit);
    }
}
