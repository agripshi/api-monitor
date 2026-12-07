package com.example.apimonitor.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * End-to-end API tests against a real PostgreSQL (Testcontainers, runs on Podman too).
 * Skipped automatically when no container runtime is available.
 */
@SpringBootTest(properties = "app.seed.enabled=true")
@AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ApiIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17-alpine");

    @Autowired
    MockMvc mvc;

    @Autowired
    ObjectMapper json;

    @Test
    void healthEndpointIsUpAndExposesNoDetails() throws Exception {
        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status", is("UP")))
                .andExpect(jsonPath("$.components").doesNotExist());
    }

    @Test
    void seededDashboardIsInternallyConsistent() throws Exception {
        String body = mvc.perform(get("/api/v1/dashboard/summary?range=24h"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataMode", is("SIMULATED")))
                .andExpect(jsonPath("$.trend", hasSize(org.hamcrest.Matchers.greaterThanOrEqualTo(24))))
                .andReturn().getResponse().getContentAsString();

        JsonNode kpis = json.readTree(body).get("kpis");
        int sum = kpis.get("upCount").asInt() + kpis.get("degradedCount").asInt()
                + kpis.get("downCount").asInt() + kpis.get("unknownCount").asInt();
        assertThat(sum).isEqualTo(kpis.get("totalMonitors").asInt());

        // The first bucket starts at floor(now - range): 24h gives 24 or 25 hourly buckets, 7d gives 7 or 8 daily ones.
        mvc.perform(get("/api/v1/dashboard/summary?range=7d"))
                .andExpect(jsonPath("$.trend", hasSize(org.hamcrest.Matchers.greaterThanOrEqualTo(7))));
        mvc.perform(get("/api/v1/dashboard/summary?range=1y"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Invalid request parameters")));
    }

    @Test
    void monitorLifecycleCreateReadUpdateSimulateArchive() throws Exception {
        String created = mvc.perform(post("/api/v1/monitors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Billing API\",\"targetUrl\":\"https://billing.example.com/health\"}"))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.currentStatus", is("UNKNOWN")))
                .andExpect(jsonPath("$.lastCheckedAt", nullValue()))
                .andExpect(jsonPath("$.degradedThresholdMs", is(800)))
                .andReturn().getResponse().getContentAsString();
        String id = json.readTree(created).get("id").asText();

        mvc.perform(patch("/api/v1/monitors/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"degradedThresholdMs\":5000}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.timeoutMs").exists());

        mvc.perform(patch("/api/v1/monitors/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Billing API v2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name", is("Billing API v2")));

        mvc.perform(post("/api/v1/monitors/" + id + "/checks/simulate"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.source", is("SIMULATED")));
        mvc.perform(get("/api/v1/monitors/" + id + "/checks")).andExpect(jsonPath("$", hasSize(1)));
        mvc.perform(get("/api/v1/monitors/" + id)).andExpect(jsonPath("$.currentStatus", not("UNKNOWN")));

        mvc.perform(delete("/api/v1/monitors/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/monitors/" + id)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/monitors/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void validationErrorsUseProblemDetailShape() throws Exception {
        mvc.perform(post("/api/v1/monitors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"ab\",\"targetUrl\":\"http://x.example.com\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.title", is("Validation failed")))
                .andExpect(jsonPath("$.instance", is("/api/v1/monitors")))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.targetUrl").exists())
                .andExpect(jsonPath("$.stackTrace").doesNotExist());

        mvc.perform(post("/api/v1/monitors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Valid name\",\"targetUrl\":\"https://x.example.com\",\"mode\":\"HTTP_ALLOWLISTED\"}"))
                .andExpect(status().isUnprocessableEntity());

        mvc.perform(post("/api/v1/monitors").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Valid name\",\"targetUrl\":\"https://x.example.com\",\"admin\":true}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.admin", is("This field is not supported.")));
    }

    @Test
    void listsAreFilteredAndPaged() throws Exception {
        mvc.perform(get("/api/v1/monitors?size=3&page=0"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(3)))
                .andExpect(jsonPath("$.size", is(3)));
        mvc.perform(get("/api/v1/monitors?status=DOWN")).andExpect(jsonPath("$.items[0].name", is("Orders API")));
        mvc.perform(get("/api/v1/monitors?size=0")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/monitors?status=BROKEN")).andExpect(status().isBadRequest());

        mvc.perform(get("/api/v1/incidents?status=OPEN&sort=openedAt,desc"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].status", is("OPEN")));
        mvc.perform(get("/api/v1/incidents?sort=name,asc")).andExpect(status().isBadRequest());
    }

    @Test
    void disabledMonitorCannotRunChecks() throws Exception {
        String list = mvc.perform(get("/api/v1/monitors?search=inventory")).andReturn().getResponse().getContentAsString();
        String id = json.readTree(list).get("items").get(0).get("id").asText();
        mvc.perform(post("/api/v1/monitors/" + id + "/checks/simulate")).andExpect(status().isConflict());
    }
}
