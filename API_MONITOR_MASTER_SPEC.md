# API Monitor — Master Product & Engineering Specification

> **Status:** implementation-ready reference specification · **Version:** 1.0 · **Prepared:** 2026-10-30  
> **Audience:** GitHub Copilot CLI, maintainers, contributors, reviewers.  
> **Execution instruction:** Read this entire document and `AGENTS.md` before creating a plan or writing code. Do not treat illustrative examples as existing functionality. Plan and implement **vertical slices**, with a functional frontend at the earliest milestone.

---

## 0. Mission and context

Build **API Monitor**, a professional, responsive, full-stack monitoring dashboard demonstrating end-to-end feature delivery with React and Spring Boot. The developer is an experienced Java/.NET engineer **learning React from zero**, in parallel with **Meta React Basics on Coursera**. Code and architecture must be production-minded, but small enough to understand, run locally, demonstrate, and explain independently.

**Annual performance goal to demonstrate:**

1. Complete one structured React course (the external Meta React Basics course; **do not claim a course certificate from this repository**).
2. Build a practical React dashboard or CRUD app (this repository).
3. Implement reusable React components, Hooks, and state management.
4. Integrate React frontend with real backend REST APIs.

**Success = a running, tested, documented React frontend consuming a running Spring Boot REST API with PostgreSQL, seeded data, CRUD, dashboard, incident history, and a polished demo.** Real external HTTP probing is an optional controlled extension, not a precondition for completion. Distinguish simulated telemetry clearly from actual monitoring.

### Working principles

- **Frontend-first, learning-oriented:** build the React shell and mock adapter before the backend; demonstrate JSX, props, `useState`, `useEffect` where appropriate, reusable components, custom Hooks, controlled forms, composition, and React Router.
- **Vertical slices:** working UI + data flow + tests, not 20 disconnected scaffolds.
- **Real API integration:** mock and real services must have the same domain DTOs; switching via configuration must require no UI rewrites.
- **Minimal justified complexity:** JavaScript + JSX initially, **not TypeScript**, no Redux, no microservices, no distributed queue, no Kubernetes, no complex auth in MVP.
- **Safe by default:** no unvalidated user-supplied network probing; never claim synthetic checks are real.
- **Reviewable changes:** keep phases separate, verify build/tests, and produce an educational explanation of implemented React concepts after each phase.

## 1. Scope and priorities

### P0 — MVP, mandatory for annual-goal demonstration

1. Vite + React SPA with responsive application shell (sidebar/header/content), global UI tokens, navigation and accessible UI.
2. **Dashboard** with KPI cards (total active monitors, healthy/up, degraded, down, availability), service status summary, response-time trend, recent incidents, and time range selector (`24h` / `7d`).
3. **Monitor list** with search, status filter, pagination, create/edit/archive and detail navigation.
4. **Monitor details** with current status, target URL display (safe/demo-labeled), thresholds, latest checks, response-time chart and related incidents.
5. **Create/edit monitor form** with client and server validation, loading, error, success, unsaved-changes handling where feasible.
6. **Incidents list** with status (open/resolved), severity, affected monitor, opened/resolved timestamps, sorting and empty state.
7. Reusable React primitives (Button, Input, Select, Badge/StatusBadge, Card, DataTable, Modal/ConfirmDialog, EmptyState, Spinner/Skeleton, ErrorState, PageHeader, ChartContainer, Toast).
8. Feature-focused custom Hooks and API service modules; separate UI state from server state.
9. Spring Boot REST API + PostgreSQL, migrations, service layer, validation, standardized errors, DTOs, pagination, deterministic **simulated demo telemetry**.
10. Integration, automated tests, local startup instructions, documented API, basic CI, demo walkthrough and evidence mapping to annual-goal criteria.

### P1 — Recommended after MVP

- Manual **"Run check"** on a **SIMULATED** monitor, clearly labeled simulated; generate a check result and recompute metrics/incidents.
- Polling/refetch every 30–60 seconds while dashboard is visible; pause or reduce unnecessary work when hidden if practical.
- Monitor enable/disable, create/edit thresholds, history range and URL validation.
- Error and loading UX polish, keyboard navigation, accessible chart summaries, mobile/tablet behavior.

### P2 — Optional stretch features, only after P0/P1 are green

- Controlled, allowlisted **real HTTP health checks**; harden against SSRF as described in section 9.
- Scheduled checks using Spring scheduling with concurrency limits and clean shutdown.
- CSV exports, alert rules / notifications, authentication/authorization, deployments, advanced sorting, live updates via SSE/WebSocket.

### Explicitly out of MVP scope

OAuth / multi-tenant auth, customer billing, public uptime SLAs, email delivery, SMS, paid monitoring providers, distributed workers, infrastructure provisioning, CI release deployment, API-key integrations, arbitrary internet URL probing, high-frequency telemetry, anomaly ML, multi-region monitoring. Do not add them without an approved scope change.

## 2. Personas and user journeys

**Primary user:** developer or small engineering team reviewing a handful of internal/demo APIs.

**J1 — See health at a glance:** open `/dashboard` → inspect KPIs for last 24h → see current UP/DEGRADED/DOWN statuses → switch to 7d → charts/cards update coherently → click a monitor.

**J2 — Manage a monitor:** open `/monitors` → search/filter → create a monitor with name, URL-like display target, simulated mode, threshold, interval and description → see it in list → edit fields → optionally archive with confirmation.

**J3 — Investigate a failure:** from dashboard/recent incidents click an open incident → inspect monitor detail, response times and recent failed checks → return to incidents list.

**J4 — Live-ish demo:** a seeded dataset displays meaningful trends, state changes and at least one open and one resolved incident. Optionally run one simulated check and refresh status; UI explicitly says **"Demo data — simulated checks"**.

**J5 — Handle errors:** backend unavailable → clear non-technical error and retry; empty search → informative empty state; failed mutation → user retains form data and sees error; missing monitor → Not Found page.

## 3. Design and UX requirements

**Visual language:** clean developer-tool SaaS dashboard; no external design asset is required. Light theme default. Use CSS variables (`--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-border`, `--color-primary`, `--color-success`, `--color-warning`, `--color-danger`), consistent spacing scale, typography, border radius. Optional dark mode only after MVP.

**Suggested layout (desktop):** sidebar width ~240px, top header with app name, environment/demo badge and refresh; content max width ~1440px. Dashboard KPI cards grid; chart and status breakdown; status table and incidents beneath. Tablet sidebar collapses; mobile horizontal overflow managed for data tables, no hidden primary actions.

**Routes:**

| Path | Page | P0 |
|---|---|---|
| `/` | redirect to `/dashboard` | yes |
| `/dashboard` | summary, trends, incidents | yes |
| `/monitors` | searchable/filterable list + create action | yes |
| `/monitors/new` | create monitor | yes |
| `/monitors/:monitorId` | monitor detail | yes |
| `/monitors/:monitorId/edit` | edit monitor | yes |
| `/incidents` | incidents table | yes |
| `*` | Not Found | yes |

**Accessibility:** semantic HTML, visible keyboard focus, keyboard-accessible dialogs, labelled fields, inline validation, `aria-live` for mutation messages, do not convey statuses by color alone, chart text alternatives / accessible summary. Ensure clear empty, error, loading, and success states on all major screens.

**Status semantics:**

| Status | Meaning | UI presentation |
|---|---|---|
| `UP` | last valid check HTTP success and fast enough | green + "Up" |
| `DEGRADED` | last valid check HTTP success but above threshold | amber + "Degraded" |
| `DOWN` | last valid check failed/timeout/invalid status | red + "Down" |
| `UNKNOWN` | never checked or status is stale | gray + "Unknown" |

All statuses must be represented by **one shared `StatusBadge` component** and one domain mapping, not duplicated string conditions throughout pages.

**User-facing copy:** professional, concise, English. Use exact labels for actions and filters. Date/time displayed in the browser locale with timezone indicated if ambiguous; API timestamps always ISO-8601 UTC.

## 4. Technical stack and constraints

### Frontend

- React (stable, function components, Hooks, JSX).
- Vite, **JavaScript** template (`react`), npm, ES modules. Prefer current supported **Node LTS**; Vite currently needs Node >=20.19 or >=22.12; verify before setup.
- React Router using the **current declarative API from `react-router`**.
- TanStack Query (current compatible version) for remote state, cache, loading/refetch/mutations; use local `useState` for form values, filters, dialog state. Use Context only when justified (e.g., toast system), no Redux.
- Recharts for simple charts, after checking compatible release; if unavailable, choose similarly maintained accessible library and document why.
- Native CSS/CSS Modules + design tokens; avoid large component frameworks until primitives have been demonstrated.
- ESLint; Prettier (project-level config); npm scripts `dev`, `build`, `lint`, `test`, `test:coverage` and `test:e2e` when implemented.
- Tests: Vitest + React Testing Library + `@testing-library/user-event`, MSW for API mocking; Playwright for end-to-end smoke journeys (in later phase).

### Backend

- Java 17 or newer compatible with user environment; **Spring Boot 3.5.x latest supported patch** (unless dependency verification gives a compelling reason for a later compatible stable line). Explicitly pin resolved version and justify major upgrade. Maven wrapper, Spring Web, Validation, Data JPA, Actuator, PostgreSQL driver, Flyway, test dependencies.
- PostgreSQL 16+ in Docker Compose; no shared external database.
- Java package naming: `com.example.apimonitor` unless organization-specific namespace exists.
- Package by feature where convenient (`monitor`, `check`, `incident`, `dashboard`, `common`). Separate controller / service / repository / DTO, never return JPA entities directly.
- `@ControllerAdvice` / `ProblemDetail` style standardized error responses; UUID IDs; UTC timestamps using `Instant`; validation on inputs.
- OpenAPI specification and optional Swagger UI via a version-compatible extension; keep API docs in `docs/API_CONTRACT.md` too.
- Database schema migrations with Flyway; transactions around updates; indexes on `monitor_id, checked_at DESC` and incident/status lookup.
- Tests: JUnit 5, MockMvc, service tests, optionally Testcontainers PostgreSQL integration tests. Do not require Docker for all fast unit tests.

### Deployment / local dev

- `frontend/`, `backend/`, `docs/`, `.github/` monorepo.
- `docker compose up -d db` starts PostgreSQL; frontend/backend local in separate terminals. Optional `docker compose up --build` after baseline established.
- `.env.example` only; never commit actual secrets. `VITE_API_BASE_URL` defaults to `/api/v1` behind Vite dev proxy; config `VITE_DATA_SOURCE=mock|api` or comparable.
- Choose consistent local ports e.g., `5173` (React), `8080` (API), `5432` (DB); ensure these are configurable.
- GitHub Actions: frontend lint/test/build, backend `./mvnw verify`; integration job only when Docker-supported runner configured.

**Dependency policy:** check official documentation before installing. Avoid hard-coding speculative/latest versions in source examples; pin the installed lockfile. Do not silently generate a TypeScript app.

## 5. Domain model and rules

### 5.1 `Monitor`

| Field | Type | Rules |
|---|---|---|
| `id` | UUID | server-generated, immutable |
| `name` | string | required, trimmed, 3–100 chars |
| `description` | string/null | max 500 chars |
| `targetUrl` | string | required, valid absolute HTTPS URL for display; no network request in `SIMULATED` mode; max 2048 chars |
| `mode` | enum | `SIMULATED` in MVP; `HTTP_ALLOWLISTED` deferred |
| `enabled` | boolean | default true |
| `degradedThresholdMs` | integer | 100–10000; default 800 |
| `timeoutMs` | integer | 500–15000; default 3000; must be >= degraded threshold |
| `intervalSeconds` | integer | allowed values 60, 300, 600, 900; default 300; scheduling optional |
| `createdAt`, `updatedAt` | timestamp UTC | server maintained |
| `archivedAt` | timestamp UTC/null | null => visible; archive is soft-delete |

**Derived fields returned by API:** `currentStatus`, `lastCheckedAt`, `lastResponseTimeMs` (all nullable/`UNKNOWN` as appropriate); do not redundantly store derived status without explicit consistency strategy. If last check age > `3 * intervalSeconds`, `currentStatus=UNKNOWN` even if last check was UP (applies to current status, historical checks remain).

**Form rules:** MVP UI creates simulated monitors only and prominently indicates **"Simulated monitor; no outbound network requests"**. UI may collect a URL as metadata, but this does **not** authorize probing it. Once archived, monitor is excluded from normal lists and new checks; API returns 404 for ordinary detail reads unless a separate authorized archive endpoint is deliberately added.

### 5.2 `CheckResult`

| Field | Type | Rules |
|---|---|---|
| `id` | UUID | server-generated |
| `monitorId` | UUID | existing non-archived monitor |
| `checkedAt` | Instant | UTC |
| `status` | enum | `UP`, `DEGRADED`, `DOWN` |
| `responseTimeMs` | integer/null | nonnegative, null on timeout/no response |
| `httpStatusCode` | integer/null | 100–599 when available |
| `errorCode` | enum/null | `TIMEOUT`, `NETWORK_ERROR`, `HTTP_ERROR`, `NOT_ALLOWED`, `INTERNAL_ERROR` |
| `source` | enum | `SIMULATED`, `HTTP` |

Rule: in real HTTP mode, 2xx with latency <= threshold => UP; 2xx with latency > threshold => DEGRADED; non-2xx, transport error or timeout => DOWN. Redirects are not followed. The same status taxonomy applies to simulated checks. No claim of real latency for simulated rows.

### 5.3 `Incident`

| Field | Type | Rules |
|---|---|---|
| `id` | UUID | server-generated |
| `monitorId` | UUID | associated monitor |
| `title` | string | concise failure description |
| `severity` | enum | `WARNING` or `CRITICAL` |
| `openedAt` | Instant | when DOWN begins |
| `resolvedAt` | Instant/null | null => OPEN |
| `cause` | string/null | sanitized technical summary |

Incident rule for P0/P1 simulated checks: create incident on **transition from non-DOWN to DOWN**; keep same open incident for consecutive DOWN results; resolve on subsequent UP/DEGRADED. Seed one ongoing DOWN incident and at least one resolved incident. Do not create duplicate open incidents for a monitor. `UNKNOWN` caused by staleness does not open/resolve an incident by itself.

### 5.4 Time ranges, KPIs, aggregation

- Supported range params: `24h`, `7d` (MVP), anchored to request-time UTC. Use an inclusive lower bound and exclusive upper bound consistently.
- `totalMonitors` = count of enabled, non-archived monitors; `upCount`, `degradedCount`, `downCount`, `unknownCount` partition total.
- Define **availability** using check outcomes within range: `(UP + DEGRADED checks) / (UP + DEGRADED + DOWN checks) * 100`; unknown/no-check monitors do not affect denominator. Return `null` when there are no checks, show `N/A` (not 100%). This is a **check-based estimate**, not a continuous uptime SLA.
- `errorRatePercent` = `DOWN / all check results in range * 100`; `null` if none.
- `avgResponseTimeMs` and `p95ResponseTimeMs` computed only from successful UP/DEGRADED checks with non-null latency; `null` if empty. For small datasets use deterministic nearest-rank P95 (`sorted[ceil(0.95*N)-1]`); document and test.
- Trend points for `24h`: hourly UTC buckets; `7d`: daily UTC buckets. Each point returns `timestamp`, `avgResponseTimeMs`, `p95ResponseTimeMs`, `checkCount`, `downCount`; use null for latency if no successful checks. Chart gaps must not pretend missing checks are zeros.
- Order most recent first for checks/incidents; stable tie-break by ID.
- Response payloads must not include duplicate or contradictory derived statuses; derive consistently using a shared service.

## 6. API contract — v1 (single source of truth)

Base: `/api/v1`, `Content-Type: application/json`; ISO-8601 UTC timestamps with `Z`; UUID strings; page numbers zero-based; page size default 10 max 100; return errors as `application/problem+json` (or consistent JSON if content negotiation requires).

### 6.1 Endpoints

| Method | Path | Purpose | Expected codes |
|---|---|---|---|
| `GET` | `/health` | demo/API readiness summary (no secrets) | 200/503 |
| `GET` | `/dashboard/summary?range=24h` | KPIs, trend, status breakdown | 200/400 |
| `GET` | `/monitors?page=0&size=10&search=&status=&enabled=` | list, filters, paging | 200/400 |
| `POST` | `/monitors` | create SIMULATED monitor | 201/400/422 |
| `GET` | `/monitors/{id}` | monitor detail | 200/404 |
| `PATCH` | `/monitors/{id}` | update allowed fields | 200/400/404/422 |
| `DELETE` | `/monitors/{id}` | archive monitor | 204/404 |
| `GET` | `/monitors/{id}/checks?range=24h&limit=100` | recent check results | 200/400/404 |
| `POST` | `/monitors/{id}/checks/simulate` | optional P1 demo check; **never real HTTP** | 201/400/404/409 |
| `GET` | `/incidents?page=0&size=10&status=OPEN&monitorId=` | incidents list | 200/400 |

No arbitrary `POST /probe?url=...` endpoint in MVP. If supporting `sort`, define an explicit allowlist of sortable fields; avoid passing raw user columns to SQL.

### 6.2 Standard pagination envelope

```json
{
  "items": [
    {
      "id": "1c34bd64-0b78-4dc4-9d7d-9ac4914f20df",
      "name": "Payments API",
      "description": "Demo payments gateway",
      "targetUrl": "https://example.com/payments/health",
      "mode": "SIMULATED",
      "enabled": true,
      "degradedThresholdMs": 800,
      "timeoutMs": 3000,
      "intervalSeconds": 300,
      "currentStatus": "UP",
      "lastCheckedAt": "2026-10-30T12:00:00Z",
      "lastResponseTimeMs": 123,
      "createdAt": "2026-10-25T09:00:00Z",
      "updatedAt": "2026-10-25T09:00:00Z"
    }
  ],
  "page": 0,
  "size": 10,
  "totalElements": 6,
  "totalPages": 1
}
```

Dates, UUIDs and counts above are **illustrative**, never promise these literal values to tests.

### 6.3 POST /monitors request

```json
{
  "name": "Payments API",
  "description": "Demo payments gateway",
  "targetUrl": "https://example.com/payments/health",
  "mode": "SIMULATED",
  "enabled": true,
  "degradedThresholdMs": 800,
  "timeoutMs": 3000,
  "intervalSeconds": 300
}
```

Returns `201 Created`, `Location: /api/v1/monitors/{id}` and monitor detail DTO. In MVP reject `mode != SIMULATED`. PATCH accepts only `name`, `description`, `targetUrl`, `enabled`, thresholds and interval; reject unknown fields if practical. POST/ PATCH URLs are **stored for display only**, with no automatic outbound request. Use clear validation of supported URL scheme and limits.

### 6.4 Dashboard summary response

```json
{
  "range": "24h",
  "generatedAt": "2026-10-30T12:00:00Z",
  "dataMode": "SIMULATED",
  "kpis": {
    "totalMonitors": 6,
    "upCount": 3,
    "degradedCount": 1,
    "downCount": 1,
    "unknownCount": 1,
    "availabilityPercent": 96.7,
    "errorRatePercent": 3.3,
    "avgResponseTimeMs": 212.5,
    "p95ResponseTimeMs": 790
  },
  "trend": [
    {
      "timestamp": "2026-10-30T11:00:00Z",
      "avgResponseTimeMs": 210,
      "p95ResponseTimeMs": 415,
      "checkCount": 15,
      "downCount": 1
    }
  ],
  "recentIncidents": [
    {
      "id": "41f5a48c-8176-4b48-9a69-2a266c698fe6",
      "monitorId": "1c34bd64-0b78-4dc4-9d7d-9ac4914f20df",
      "monitorName": "Payments API",
      "title": "Health check failed",
      "severity": "CRITICAL",
      "status": "OPEN",
      "openedAt": "2026-10-30T11:30:00Z",
      "resolvedAt": null
    }
  ]
}
```

The example count values are independent illustrative examples, not a validated mathematically consistent fixture; **tests must assert internally consistent data generated from one dataset**, not hardcode this snippet.

### 6.5 Check result sample

```json
{
  "id": "acaf063e-5d0d-4056-bf43-e62ae2384b02",
  "monitorId": "1c34bd64-0b78-4dc4-9d7d-9ac4914f20df",
  "checkedAt": "2026-10-30T11:30:00Z",
  "status": "DOWN",
  "responseTimeMs": null,
  "httpStatusCode": null,
  "errorCode": "TIMEOUT",
  "source": "SIMULATED"
}
```

### 6.6 Error response example

```json
{
  "type": "about:blank",
  "title": "Validation failed",
  "status": 400,
  "detail": "The submitted monitor data is invalid.",
  "instance": "/api/v1/monitors",
  "fieldErrors": {
    "name": "Name must contain between 3 and 100 characters."
  }
}
```

Use consistent `status`, `title`, `detail`, `instance`, and optional `fieldErrors`. Never leak stack traces or database/connection secrets in the API response.

### 6.7 Contract alignment rule

Create `docs/API_CONTRACT.md` (or OpenAPI YAML) from this specification **before backend API work** and keep the frontend's `api/` DTO mapping / MSW fixtures aligned. If you change a field, update tests, mock adapter, backend DTO, and docs together. Document API versioning and migration impacts.

## 7. Frontend architecture and state management

Suggested structure (adapt to existing code, don't create a directory just for aesthetics):

```text
frontend/
  src/
    app/
      App.jsx
      router.jsx
      providers.jsx
    components/
      ui/                     # Button, Card, StatusBadge, Input, Modal, Skeleton...
      layout/                 # AppShell, Sidebar, Header, PageHeader
    features/
      dashboard/
        pages/DashboardPage.jsx
        components/KpiCard.jsx
        components/ResponseTimeChart.jsx
        hooks/useDashboardSummary.js
      monitors/
        pages/MonitorsPage.jsx
        pages/MonitorDetailPage.jsx
        pages/MonitorFormPage.jsx
        components/MonitorForm.jsx
        hooks/useMonitors.js
        hooks/useMonitorMutations.js
      incidents/
        pages/IncidentsPage.jsx
        hooks/useIncidents.js
    services/
      apiClient.js
      monitorsApi.js
      dashboardApi.js
      incidentsApi.js
      mock/                   # deterministic demo data + adapters
    lib/
      formatters.js
      status.js
      queryKeys.js
      validation.js
    styles/
      tokens.css
      global.css
    test/
      setup.js
  public/
  package.json
```

**Rules:**

1. Components should be primarily presentational, with props and controlled inputs; business API calls reside in service modules and feature Hooks.
2. Use `useState` for UI-only state (search input, modal visibility); URL search params for shareable filters (`status`, `search`, `page`, `range` where appropriate), with validation/defaults.
3. Use TanStack Query for asynchronous API data, caching, loading, retry, invalidation on mutation. Do not copy query data into `useState` unnecessarily.
4. Custom Hooks must be meaningful (`useMonitors`, `useDashboardSummary`) not wrappers around a single constant.
5. `useEffect` only for genuinely external synchronization (e.g., document title or subscription); do not put derived calculations in an effect.
6. Avoid index keys for lists; use stable IDs. Never mutate state arrays/objects directly.
7. Use stable formatting helpers for percentages, milliseconds and dates. Display `N/A` for null metrics; never show fabricated zeros for missing telemetry.
8. Ensure mock mode and API mode expose compatible service-level contracts and errors.
9. Use sensible testable loading UX: skeleton cards, disabled submit during mutation, retain values on error, toast on success.
10. Avoid adding large state management libraries; demonstrate React Hooks and state handling explicitly.

**Learning notes required per phase:** in `docs/LEARNING_LOG.md`, add concise entries: components/props used, Hooks used, how frontend state vs server state are handled, why this approach differs from Angular, and a short "How to explain this at work" summary.

## 8. Backend data, persistence, and demo engine

### Database

Tables: `monitors`, `check_results`, `incidents`, with constraints and FK/indexes matching section 5. Prefer archival field for monitors; check/incident history remains after archive. Document deletion behavior and API error cases.

### Seed data

On dev/demo startup, create **6+ monitors** with varied statuses, 7 days of representative recent checks (hourly sampling acceptable; avoid 5-minute 7d explosion unless reasonable), one degraded monitor, one down monitor, at least one resolved incident and one open incident. Use a deterministic pseudorandom seed so tests can assert expected patterns, with timestamps relative to a fixed test clock or current startup clock. Startup must be idempotent: **do not reseed on every app restart if monitors exist**. Fixtures in frontend mock mode must match the same shape and semantics.

Every simulated dataset and derived metric must carry or be accompanied by a user-visible **Demo / Simulated** marker. Do not silently pass simulated telemetry off as monitoring of the entered targetUrl.

### Backend layering

- Controllers map HTTP inputs/outputs only; Bean Validation at boundaries.
- Services enforce domain invariants and orchestrate repositories.
- Repositories implement efficient DB access; avoid N+1 loops per dashboard card.
- Queries use bounds/limits. Provide a simple performance budget for six to fifty monitors, but avoid premature optimizations.
- Incident transitions from check results should be transactionally consistent; tests must cover repeated failures and recovery.
- All clock-dependent logic should support injecting `Clock` for deterministic tests.
- Database migrations (Flyway) are the only schema changes, **never use `ddl-auto=update` as a substitute in deliverable mode**.

## 9. Security and operational guardrails

**MVP mode: no outbound network traffic to user-supplied target URLs.** A URL is display-only metadata. The API must not call a stored monitor target while `mode == SIMULATED`.

If P2 real HTTP checks are implemented, require **all** of the following before enabling them:

- Explicit feature flag, **disabled by default**; trusted server-side allowlist of permitted endpoint hosts or exact URLs. No untrusted user-chosen targets.
- HTTPS only in non-demo environments. Deny localhost, loopback, link-local, RFC1918/private, multicast, IPv6 local ranges, cloud metadata endpoints, and non-allowlisted addresses; deny redirects, re-validate DNS/IP for each connection to reduce rebinding risk. An explicit dev-only allowlisted local target must never escape dev configuration.
- Short connection/read timeout, total deadlines, response-size cap, bounded concurrency, rate limiting, controlled interval, no custom auth headers in URLs, no credentials in logs, no unsupported schemes.
- Restrict network egress at the hosting/container level where feasible; app-layer checks alone are not sufficient if egress is unrestricted.
- Record per-check result safely, sanitize errors, and label `source: HTTP` only for actual outbound checks. Include tests for SSRF and redirect refusal.

Additional basics: CORS restricted to configured local frontend in dev; no wildcard production CORS; parameterized queries via JPA; validate client and server inputs; don't expose stack traces or environment secrets; no secrets committed; avoid dangerous CLI flags that bypass permission checks; no destructive git operations without explicit approval.

## 10. Testing and acceptance criteria

### Minimum frontend tests

- `StatusBadge` renders correct label and semantic indicator for all statuses.
- KPI rendering of null vs value (`N/A` semantics), trend range selection triggers correct request.
- Monitor list filter/search/pagination and empty state.
- Monitor form validation, create/edit success, error retention, archive confirmation.
- API loading/error/retry screens; 404 / unknown route.
- Data adapter tests ensure `mock` and `api` offer compatible shape.
- At least one Playwright path: dashboard → monitors → create → details → edit/archive, backed by mock or local API (clearly document mode).

### Minimum backend tests

- Request validation, paging, status filter, ID not found and archive behaviors.
- Domain status computation, stale threshold, transitions, duplicate incident prevention, recovery resolution.
- Aggregation: zero checks => null availability; degraded included in successful checks; P95 nearest-rank; 24h/7d boundaries and UTC.
- Response shape contract and error envelope.
- At least one PostgreSQL integration test when Docker is available; unit tests must run without Docker.

### Full acceptance / Definition of Done

- [ ] Local install/start instructions work on a clean machine (Node LTS, Java 17, Docker).
- [ ] `frontend`: lint + tests + build pass.
- [ ] `backend`: unit tests + package/verify pass; integration tests documented/run when supported.
- [ ] UI loads with seeded mock mode even if backend is unavailable.
- [ ] UI runs in API mode against real Spring Boot + PostgreSQL without changing page components.
- [ ] Create/list/detail/update/archive monitor journeys work via REST API.
- [ ] Dashboard and incidents show computed, consistent demo data and clearly label it simulated.
- [ ] Layout is usable at ~375px mobile and desktop widths; keyboard-accessible primary controls.
- [ ] API docs, runbook, architecture diagram/text, `LEARNING_LOG`, and demo script present.
- [ ] At least one end-to-end frontend/backend path demonstrated with requests visible in browser devtools.
- [ ] CI passes; no secrets in source or committed env files.
- [ ] `docs/ANNUAL_GOAL_EVIDENCE.md` maps concrete files/screenshots/tests to all four performance-goal criteria; Coursera completion marked **external/pending until supplied**.

## 11. Work plan — implement in this order

Create `docs/IMPLEMENTATION_PLAN.md` with milestones, concrete task IDs, dependencies, acceptance criteria, tests, and checkboxes. Use these milestones; refine sizes based on repository reality. **Do not collapse all milestones into one unreviewable PR.**

### M0 — Discovery, setup and contracts

- Inspect repository: determine whether empty or existing; preserve existing work.
- Check installed Node, Java, npm, Maven/Docker availability; document missing prerequisites, not fake success.
- Initialize Git / project scaffolding if absent; frontend Vite JavaScript React app; folder/docs structure; lint/format setup; backend scaffold may be created later.
- Establish `README.md`, `.gitignore`, `.env.example`, demo data mode, `docs/API_CONTRACT.md`, and `docs/IMPLEMENTATION_PLAN.md`.
- Create/update `docs/DECISIONS.md` with accepted technical choices and unresolved items.
- **Checkpoint:** React dev server runs with welcome shell, lint and build pass, plan exists.

### M1 — React fundamentals and design system (frontend first)

- AppShell, sidebar/header, routes and Not Found page; CSS variables and responsive layout.
- Build Button, Card, StatusBadge, Input, Select, PageHeader, LoadingState, ErrorState, EmptyState.
- Static dashboard mock with realistic seed data; no external backend dependencies.
- Tests for status display/routing/components.
- Learning log: JSX, component composition, props, map, conditional rendering.
- **Checkpoint:** presentable dashboard shell with working navigation.

### M2 — Dashboard and list with service mock adapter

- Define shared DTO shape in service modules; deterministic `mock` adapter with async behavior.
- Dashboard summary KPIs, trend chart, status overview, recent incidents, range selector.
- Monitor list search/filter/pagination with URL state and status badges.
- TanStack Query for fetch/cache/invalidations; loading, error, empty views.
- Unit/component tests with MSW/fixtures; no fake backend claims.
- **Checkpoint:** functional frontend preview independently of backend.

### M3 — CRUD and monitor detail (mock mode)

- Create/edit routes, controlled form, validation and error feedback.
- Detail page with check history, chart, incidents; archive confirmation and mutation invalidations.
- Optional simulated check-now action only with explicit demo label.
- Tests for create/edit/archive/validation and a Playwright mock-mode smoke test if environment supports browsers.
- Learning log: `useState`, callback props, custom Hooks, query mutations, immutability.
- **Checkpoint:** usable full React mock-mode workflow.

### M4 — Spring Boot + PostgreSQL real REST API

- Scaffold backend with Maven wrapper, standard health endpoint, Flyway migrations and application profiles.
- Entities/DTOs/services/repos for Monitor, CheckResult, Incident; bean validation and error handler.
- Seed data, clock-aware status/metric aggregation, endpoints from section 6.
- Backend unit + API tests; integration test as environment permits.
- **Checkpoint:** curl/API client can run end-to-end CRUD + dashboard endpoints on local database.

### M5 — Frontend/backend integration

- Implement real API adapter and Vite proxy/env configuration, CORS dev config.
- Switch `VITE_DATA_SOURCE=api` without page rewrites. Verify all flows across network boundaries, loading/errors.
- Fix contract mismatches in both layers and tests. Integrate simulated check if included in P1.
- **Checkpoint:** full-stack demo, frontend network tab clearly showing real REST API requests.

### M6 — Quality, evidence and handover

- Responsive/a11y audit, all test suites, GitHub Actions, docs, screenshots (if permitted), demo instructions.
- Add architecture, API examples, decisions, learning log, goal evidence and clear simulated/live scope.
- Summarize optional backlog and risks; don't expand scope until P0 complete.
- **Checkpoint:** annual-goal-ready repository and demo.

### M7 — Optional hardening/stretch (requires explicit approval)

- Allowlisted real HTTP probing with SSRF controls, scheduler, rate/timeout limits, test coverage and ops documentation.
- Other optional ideas from P2 only with explicit approval.

## 12. Working protocol for Copilot CLI

### At project start

1. Read this file, `AGENTS.md`, any `.github/copilot-instructions.md`, and relevant skills/agents.
2. Inspect the actual repository and tooling (do not assume files exist).
3. First create/update `docs/IMPLEMENTATION_PLAN.md` using M0–M6: tasks, dependencies, per-task status, commands to verify, unknowns, and an MVP-first critical path. Record assumptions rather than asking open-ended questions when a sensible default is in this spec.
4. Start **M0 then M1** in the same session after the plan is approved; work toward a runnable frontend baseline. Do **not** attempt M0–M6 simultaneously.
5. Run checks actually available, capture results, and leave a clear short report with implemented files, scripts, test results, unresolved risks, and the **next precise milestone**.
6. For subsequent sessions, read the checked plan, resume the **first incomplete task**, complete one vertical slice, update checkboxes, tests, docs, and learning log.

### Definition of a milestone checkpoint

At each checkpoint report:

- Implemented behavior and repository paths.
- Commands run and exact pass/fail outcome; never claim execution without running.
- API/demo mode used; never call simulated data live monitoring.
- React concepts applied with 2–4-line educational explanation.
- Known issues, pending tests, next step.

### Scope & safety

- Work only inside repository. Inspect before overwriting any file. No secrets or `.env` values printed in logs.
- Do not push, publish, enable paid infrastructure, access external services or call user-provided monitor URLs without explicit approval.
- Prefer tests and incremental changes; stop and flag real blockers instead of quietly weakening security or deleting tests.
- If tools are unavailable, leave a reproducible command and an honest note in the plan; still complete available work.

## 13. Deliverables and suggested documentation

```text
api-monitor/
  API_MONITOR_MASTER_SPEC.md
  AGENTS.md
  README.md
  .github/
    agents/
      react-frontend.agent.md
      spring-api.agent.md
      quality-reviewer.agent.md
    skills/
      react-feature/SKILL.md
      api-contract/SKILL.md
      quality-gates/SKILL.md
    workflows/ci.yml                  # created in M6
  docs/
    IMPLEMENTATION_PLAN.md           # generated first by Copilot
    API_CONTRACT.md                  # generated in M0
    DECISIONS.md                     # maintained throughout
    LEARNING_LOG.md                  # maintained throughout
    ARCHITECTURE.md                  # generated before completion
    RUNBOOK.md                       # local startup/troubleshooting
    DEMO_SCRIPT.md                   # hands-on demonstration
    ANNUAL_GOAL_EVIDENCE.md          # delivery evidence
  frontend/                           # generated by Vite
  backend/                            # generated by Spring tooling
  compose.yaml                       # when PostgreSQL added
```

## 14. Acceptance demo script (target)

1. Run local frontend with `VITE_DATA_SOURCE=mock`: show polished layout, dashboard indicators and simulated-data badge.
2. Filter/search monitors, create a simulated monitor, edit it, archive it, inspect status/detail.
3. Switch range 24h to 7d, show chart and incidents, explain data aggregation / source labeling.
4. Start database + backend; switch frontend to API mode; repeat one CRUD flow while showing browser network requests.
5. Explain reusable component/Hook architecture, testing and UI/backend separation; open frontend tests and one Spring Boot service.
6. Show README, architecture, API contract, CI status, learning log and annual-goal evidence. External Coursera certificate separately supplied by the learner when complete.

## 15. References to verify while implementing

- React build from scratch: https://react.dev/learn/build-a-react-app-from-scratch
- React learning: https://react.dev/learn
- Vite setup: https://vite.dev/guide/
- React Router declarative install: https://reactrouter.com/start/declarative/installation
- TanStack Query: https://tanstack.com/query/latest/docs/framework/react/overview
- Spring Boot Java compatibility: https://docs.spring.io/spring-boot/system-requirements.html
- GitHub Copilot CLI plan guidance: https://docs.github.com/en/copilot/how-tos/copilot-cli/cli-best-practices
- GitHub Copilot CLI agents: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli
- GitHub Copilot CLI skills: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills

**Priority order:** mandatory goal evidence > working vertical slices > correctness/tests > usability > polish > optional features. Treat every specification conflict by reporting the conflict and proposing the smallest scope-preserving fix.
