package com.linewatch.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class LineApiIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void returnsUnitsInFlowOrderWithChannels() throws Exception {
        mvc.perform(get("/api/units"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(6)))
                .andExpect(jsonPath("$[0].id").value("feeder-1"))
                .andExpect(jsonPath("$[5].id").value("packer-1"))
                .andExpect(jsonPath("$[1].channels[?(@.metric == 'PRESSURE')].critHigh").value(230.0));
    }

    @Test
    void silentLineIsShownOffline() throws Exception {
        mvc.perform(get("/api/line/state"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.units", hasSize(6)))
                .andExpect(jsonPath("$.units[0].status").value("OFFLINE"));
    }

    @Test
    void rejectsReadingsOfUnknownChannel() throws Exception {
        mvc.perform(post("/api/readings").contentType("application/json")
                        .content("[{\"unitId\":\"oven-1\",\"metric\":\"SPEED\",\"value\":1}]"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.title").value("Неизвестный канал"));
    }

    @Test
    void rejectsEmptyBatch() throws Exception {
        mvc.perform(post("/api/readings").contentType("application/json").content("[]"))
                .andExpect(status().isBadRequest());
    }
}
