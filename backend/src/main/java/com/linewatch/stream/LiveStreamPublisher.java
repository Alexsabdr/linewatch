package com.linewatch.stream;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.linewatch.api.IncidentView;
import com.linewatch.incident.IncidentChangedEvent;
import com.linewatch.line.LineStateService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Sends the line snapshot on a fixed rate and incident changes as they happen. Incident messages are
 * sent only after the transaction commits, so a screen never shows an incident that was rolled back.
 */
@Component
public class LiveStreamPublisher {

    private final LiveStreamHandler handler;
    private final LineStateService lineState;
    private final ObjectMapper json;

    public LiveStreamPublisher(LiveStreamHandler handler, LineStateService lineState, ObjectMapper json) {
        this.handler = handler;
        this.lineState = lineState;
        this.json = json;
    }

    @Scheduled(fixedRateString = "${linewatch.stream.snapshot-rate:500ms}")
    public void publishSnapshot() {
        if (handler.connections() > 0) {
            send(new StreamMessage.Snapshot(lineState.snapshot()));
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onIncidentChanged(IncidentChangedEvent event) {
        send(new StreamMessage.IncidentChanged(event.change(), IncidentView.of(event.incident())));
    }

    private void send(StreamMessage message) {
        try {
            ObjectNode node = json.valueToTree(message);
            node.put("type", message.type());
            handler.broadcast(json.writeValueAsString(node));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Cannot serialize stream message", e);
        }
    }
}
