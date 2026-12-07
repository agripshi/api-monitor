package com.example.apimonitor.monitor;

import static org.assertj.core.api.Assertions.assertThat;

import com.example.apimonitor.monitor.MonitorValidator.Values;
import java.util.Map;
import java.util.Set;
import org.junit.jupiter.api.Test;

class MonitorValidatorTest {

    private static final Set<String> ALL =
            Set.of("name", "description", "targetUrl", "enabled", "degradedThresholdMs", "timeoutMs", "intervalSeconds");

    private final MonitorValidator validator = new MonitorValidator();

    private static Values valid() {
        return new Values("Payments API", null, "https://payments.example.com/health", true, 800, 3000, 300);
    }

    @Test
    void acceptsValidValues() {
        assertThat(validator.validate(valid(), ALL)).isEmpty();
    }

    @Test
    void rejectsShortName() {
        Values v = new Values(" ab ", null, valid().targetUrl(), true, 800, 3000, 300);
        assertThat(validator.validate(v, ALL)).containsEntry("name", "Name must contain between 3 and 100 characters.");
    }

    @Test
    void rejectsNonHttpsAndCredentialUrls() {
        Map<String, String> http = validator.validate(
                new Values("Valid name", null, "http://example.com", true, 800, 3000, 300), ALL);
        Map<String, String> creds = validator.validate(
                new Values("Valid name", null, "https://user:pw@example.com", true, 800, 3000, 300), ALL);

        assertThat(http).containsEntry("targetUrl", "Target URL must be an absolute HTTPS URL.");
        assertThat(creds).containsEntry("targetUrl", "Target URL must not contain credentials.");
    }

    @Test
    void rejectsTimeoutBelowThreshold() {
        Values v = new Values("Valid name", null, valid().targetUrl(), true, 2000, 1000, 300);
        assertThat(validator.validate(v, ALL))
                .containsEntry("timeoutMs", "Timeout must be greater than or equal to the degraded threshold.");
    }

    @Test
    void rejectsUnsupportedIntervalAndLongDescription() {
        Values v = new Values("Valid name", "x".repeat(501), valid().targetUrl(), true, 800, 3000, 120);
        assertThat(validator.validate(v, ALL)).containsKeys("intervalSeconds", "description");
    }

    @Test
    void reportsOnlyRequestedFields() {
        Values v = new Values("a", null, "nope", true, 800, 3000, 300);
        assertThat(validator.validate(v, Set.of("name"))).containsOnlyKeys("name");
    }
}
