package com.example.apimonitor.monitor;

/** Derived current status. UNKNOWN is never stored on a check. */
public enum MonitorStatus {
    UP,
    DEGRADED,
    DOWN,
    UNKNOWN
}
