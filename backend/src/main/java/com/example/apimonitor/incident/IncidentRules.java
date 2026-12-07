package com.example.apimonitor.incident;

import com.example.apimonitor.check.CheckResult;
import com.example.apimonitor.check.CheckStatus;
import com.example.apimonitor.check.ErrorCode;
import com.example.apimonitor.monitor.Monitor;
import java.util.UUID;

/** Pure incident rules (spec §5.3), reused by the simulate endpoint and the demo seeder. */
public final class IncidentRules {

    public static final String TITLE = "Health check failed";

    private IncidentRules() {}

    /** WARNING for HTTP 4xx client errors, CRITICAL otherwise. */
    public static IncidentSeverity severityFor(CheckResult check) {
        Integer code = check.getHttpStatusCode();
        boolean clientError = code != null && code >= 400 && code < 500;
        return check.getErrorCode() == ErrorCode.HTTP_ERROR && clientError
                ? IncidentSeverity.WARNING
                : IncidentSeverity.CRITICAL;
    }

    public static String causeFor(CheckResult check, Monitor monitor) {
        if (check.getErrorCode() == ErrorCode.TIMEOUT) {
            return "Simulated timeout after " + monitor.getTimeoutMs() + " ms";
        }
        if (check.getErrorCode() == ErrorCode.HTTP_ERROR) {
            return "Simulated HTTP " + check.getHttpStatusCode() + " response";
        }
        return "Simulated check failure";
    }

    public static Incident open(Monitor monitor, CheckResult check) {
        return new Incident(UUID.randomUUID(), monitor.getId(), TITLE, severityFor(check),
                check.getCheckedAt(), causeFor(check, monitor));
    }

    /**
     * Applies a new check to the (optional) open incident of its monitor.
     * Returns the incident to persist, or null when nothing changes:
     * DOWN with no open incident opens one; UP/DEGRADED resolves the open one; DOWN again keeps it.
     */
    public static Incident apply(Monitor monitor, CheckResult check, Incident openIncident) {
        boolean down = check.getStatus() == CheckStatus.DOWN;
        if (down && openIncident == null) {
            return open(monitor, check);
        }
        if (!down && openIncident != null) {
            openIncident.setResolvedAt(check.getCheckedAt());
            return openIncident;
        }
        return null;
    }
}
