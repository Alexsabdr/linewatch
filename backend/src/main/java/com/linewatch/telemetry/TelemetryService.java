package com.linewatch.telemetry;

import com.linewatch.incident.IncidentService;
import com.linewatch.unit.LineCatalog;
import com.linewatch.unit.MetricChannel;
import org.springframework.stereotype.Service;

/** Entry point for every reading, whether it comes from the simulator or from the ingest API. */
@Service
public class TelemetryService {

    private final LineCatalog catalog;
    private final TelemetryBuffer buffer;
    private final ReadingWriter writer;
    private final ThresholdEvaluator evaluator;
    private final IncidentService incidents;

    public TelemetryService(LineCatalog catalog, TelemetryBuffer buffer, ReadingWriter writer,
                            ThresholdEvaluator evaluator, IncidentService incidents) {
        this.catalog = catalog;
        this.buffer = buffer;
        this.writer = writer;
        this.evaluator = evaluator;
        this.incidents = incidents;
    }

    public void ingest(Reading reading) {
        MetricChannel channel = catalog.channel(reading.channel())
                .orElseThrow(() -> new UnknownChannelException(reading.channel()));
        buffer.add(reading);
        writer.enqueue(reading);
        evaluator.evaluate(channel, reading.value()).ifPresentOrElse(
                violation -> incidents.onViolation(reading.channel(), violation, reading.value()),
                () -> incidents.onNormal(reading.channel()));
    }
}
