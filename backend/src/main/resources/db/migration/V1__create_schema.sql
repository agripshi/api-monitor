CREATE TABLE public.monitors (
    id                    UUID         PRIMARY KEY,
    name                  VARCHAR(100) NOT NULL,
    description           VARCHAR(500),
    target_url            VARCHAR(2048) NOT NULL,
    mode                  VARCHAR(30)  NOT NULL,
    enabled               BOOLEAN      NOT NULL,
    degraded_threshold_ms INTEGER      NOT NULL,
    timeout_ms            INTEGER      NOT NULL,
    interval_seconds      INTEGER      NOT NULL,
    created_at            TIMESTAMPTZ  NOT NULL,
    updated_at            TIMESTAMPTZ  NOT NULL,
    archived_at           TIMESTAMPTZ,
    CONSTRAINT ck_monitors_mode CHECK (mode = 'SIMULATED'),
    CONSTRAINT ck_monitors_name_length CHECK (char_length(name) BETWEEN 3 AND 100),
    CONSTRAINT ck_monitors_threshold CHECK (degraded_threshold_ms BETWEEN 100 AND 10000),
    CONSTRAINT ck_monitors_timeout CHECK (timeout_ms BETWEEN 500 AND 15000 AND timeout_ms >= degraded_threshold_ms),
    CONSTRAINT ck_monitors_interval CHECK (interval_seconds IN (60, 300, 600, 900))
);

CREATE INDEX ix_monitors_active ON public.monitors (name) WHERE archived_at IS NULL;

CREATE TABLE public.check_results (
    id                UUID        PRIMARY KEY,
    monitor_id        UUID        NOT NULL REFERENCES public.monitors (id),
    checked_at        TIMESTAMPTZ NOT NULL,
    status            VARCHAR(10) NOT NULL,
    response_time_ms  INTEGER,
    http_status_code  INTEGER,
    error_code        VARCHAR(30),
    source            VARCHAR(20) NOT NULL,
    CONSTRAINT ck_checks_status CHECK (status IN ('UP', 'DEGRADED', 'DOWN')),
    CONSTRAINT ck_checks_source CHECK (source IN ('SIMULATED', 'HTTP')),
    CONSTRAINT ck_checks_response_time CHECK (response_time_ms IS NULL OR response_time_ms >= 0),
    CONSTRAINT ck_checks_http_status CHECK (http_status_code IS NULL OR http_status_code BETWEEN 100 AND 599)
);

CREATE INDEX ix_check_results_monitor_checked_at ON public.check_results (monitor_id, checked_at DESC);
CREATE INDEX ix_check_results_checked_at ON public.check_results (checked_at);

CREATE TABLE public.incidents (
    id           UUID         PRIMARY KEY,
    monitor_id   UUID         NOT NULL REFERENCES public.monitors (id),
    title        VARCHAR(200) NOT NULL,
    severity     VARCHAR(10)  NOT NULL,
    opened_at    TIMESTAMPTZ  NOT NULL,
    resolved_at  TIMESTAMPTZ,
    cause        VARCHAR(500),
    CONSTRAINT ck_incidents_severity CHECK (severity IN ('WARNING', 'CRITICAL')),
    CONSTRAINT ck_incidents_resolution CHECK (resolved_at IS NULL OR resolved_at >= opened_at)
);

CREATE INDEX ix_incidents_monitor_opened_at ON public.incidents (monitor_id, opened_at DESC);
CREATE INDEX ix_incidents_opened_at ON public.incidents (opened_at DESC);
-- At most one open incident per monitor (spec §5.3), enforced by the database as well.
CREATE UNIQUE INDEX ux_incidents_one_open_per_monitor ON public.incidents (monitor_id) WHERE resolved_at IS NULL;
