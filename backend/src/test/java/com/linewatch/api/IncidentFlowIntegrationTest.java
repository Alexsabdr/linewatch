package com.linewatch.api;

import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.linewatch.telemetry.ReadingWriter;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * The whole path: a reading above the limit opens an incident, an operator acknowledges and closes it.
 * These tests leave readings and incidents behind, so the shared context is thrown away afterwards:
 * otherwise a class that runs later sees a line that is no longer silent.
 */
@SpringBootTest
@DirtiesContext
@AutoConfigureMockMvc
@ActiveProfiles("test")
class IncidentFlowIntegrationTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private ReadingWriter writer;

    @Test
    void criticalReadingOpensIncidentThatOperatorHandles() throws Exception {
        send("oven-1", "TEMPERATURE", 955);

        JsonNode page = read(mvc.perform(get("/api/incidents")
                        .param("unitId", "oven-1").param("status", "OPEN").param("severity", "CRITICAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].kind").value("THRESHOLD"))
                .andExpect(jsonPath("$.items[0].message").value("Температура 955,0 °C выше порога 940,0")));
        long id = page.at("/items/0/id").asLong();

        mvc.perform(post("/api/incidents/{id}/acknowledge", id).contentType("application/json")
                        .content("{\"operator\":\"Иванов\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACKNOWLEDGED"))
                .andExpect(jsonPath("$.acknowledgedBy").value("Иванов"));

        mvc.perform(post("/api/incidents/{id}/resolve", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"));

        mvc.perform(post("/api/incidents/{id}/resolve", id))
                .andExpect(status().isConflict());
    }

    @Test
    void repeatedViolationsKeepASingleIncidentAndEscalate() throws Exception {
        send("press-1", "PRESSURE", 215);
        send("press-1", "PRESSURE", 218);
        send("press-1", "PRESSURE", 236);

        mvc.perform(get("/api/incidents").param("unitId", "press-1").param("metric", "PRESSURE")
                        .param("status", "OPEN"))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.items[0].severity").value("CRITICAL"));
    }

    @Test
    void incidentIsClosedAutomaticallyWhenValueRecovers() throws Exception {
        send("cooler-1", "TEMPERATURE", 65);
        send("cooler-1", "TEMPERATURE", 40);
        send("cooler-1", "TEMPERATURE", 41);

        mvc.perform(get("/api/incidents").param("unitId", "cooler-1").param("status", "RESOLVED"))
                .andExpect(jsonPath("$.total").value(1));
    }

    @Test
    void searchesJournalByText() throws Exception {
        send("feeder-1", "VIBRATION", 9.5);

        mvc.perform(get("/api/incidents").param("q", "ВИБРАЦИЯ"))
                .andExpect(jsonPath("$.total").value(greaterThanOrEqualTo(1)));
    }

    @Test
    void readingsAreStoredForHistory() throws Exception {
        send("conveyor-1", "SPEED", 117);
        writer.flush();

        mvc.perform(get("/api/units/conveyor-1/channels/SPEED/history"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].v").value(117.0));
        mvc.perform(get("/api/units/conveyor-1/channels/SPEED/recent"))
                .andExpect(jsonPath("$[-1].v").value(117.0));
    }

    @Test
    void statsCountIncidentsByHour() throws Exception {
        send("packer-1", "TEMPERATURE", 72);

        mvc.perform(get("/api/incidents/stats"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lastDayHourly['packer-1']", org.hamcrest.Matchers.hasSize(24)))
                .andExpect(jsonPath("$.lastDayHourly['packer-1'][23]").value(greaterThanOrEqualTo(1)));
    }

    @Test
    void unknownIncidentIs404() throws Exception {
        mvc.perform(get("/api/incidents/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.title").value("Инцидент не найден"));
    }

    private void send(String unitId, String metric, double value) throws Exception {
        mvc.perform(post("/api/readings").contentType("application/json").content(
                        "[{\"unitId\":\"%s\",\"metric\":\"%s\",\"value\":%s}]".formatted(unitId, metric, value)))
                .andExpect(status().isAccepted());
    }

    private JsonNode read(org.springframework.test.web.servlet.ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
