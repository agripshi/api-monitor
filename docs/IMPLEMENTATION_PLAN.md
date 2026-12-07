# API Monitor — Implementation Plan

> **Source of truth:** `API_MONITOR_MASTER_SPEC.md` (v1.0) + `AGENTS.md`.
> **Plan status:** 🟡 under review (awaiting approval) · **Created:** 2026-10-30
> **Status legend:** `[ ]` to do · `[~]` in progress · `[x]` completed and verified · `[!]` blocked · `⏸` deferred (P2)
> Language: project documentation in Italian; code, UI copy and API in English (spec §3).

---

## 1. Initial reconnaissance (performed on 2026-10-30)

| Item | Actual outcome | Impact |
|---|---|---|
| Repository | Contains only the spec, `AGENTS.md`, `START_HERE.md`, `docs/COPILOT_FIRST_PROMPT.md`, 3 agents, 3 skills. **No code, no `.git`.** | Greenfield: M0 initializes Git and the scaffolding. |
| Node.js | `v25.1.0` ("Current" release, **not LTS**) | Compatible with Vite 8 (requires ≥20.19/≥22.12). Moving to Node 24 LTS is recommended; `engines` + `.nvmrc` are documented. |
| npm | `11.6.4` | OK |
| Git | `2.45.1` | OK |
| Java | default `1.8.0_341`; **JDK 17.0.20 installed** in `C:\Program Files\Java\jdk-17.0.20.1` | M4 requires `JAVA_HOME` → JDK 17. Not blocking for M0–M3. |
| Maven | `3.9.16` | OK (M4 will use the Maven Wrapper anyway). |
| Docker | Not installed, replaced by **Podman 5.8.3** (WSL machine running) | ✅ PostgreSQL 17 started and verified with Podman; `podman compose` available (D-012) |
| Current npm versions (registry) | vite 8.3.5 · react 19.3.1 · react-router 8.5.1 · @tanstack/react-query 5.105.0 · recharts 3.10.1 · vitest 5.0.5 · msw 3.0.3 · @testing-library/react 16.3.3 · eslint 10.14.0 | Actual versions are pinned by `package-lock.json`, not hard-coded in the docs. |

## 2. Assumptions (spec defaults, unless stated otherwise)

- A1. Monorepo `frontend/`, `backend/`, `docs/`, `.github/` in the current root.
- A2. **JavaScript + JSX** frontend (no TypeScript), native CSS + CSS Modules + CSS design tokens.
- A3. Ports: 5173 (React), 8080 (API), 5432 (DB), configurable.
- A4. `VITE_DATA_SOURCE=mock` is the default until M5 is complete.
- A5. Git initialized locally; **no push / remote** without explicit approval.
- A6. Deterministic mock dataset (PRNG with fixed seed), timestamps relative to an injectable "now" for tests.
- A7. No network requests to `targetUrl` in any milestone ≤ M6 (spec §9).

## 3. Open questions

- ~~Q1. Install Docker Desktop before M4 or use a native local PostgreSQL?~~ → **Resolved:** Podman is used (D-012).
- Q2. Move to Node 24 LTS? (default: recommended, non-blocking)
- Q3. Remote GitHub repository for CI (M6)? (default: CI written and validated locally, no push)

## 4. Critical path to the full-stack demo

```
M0 ─► M1 ─► M2 ─► M3 ─┐
                      ├─► M5 ─► M6
M0(API_CONTRACT) ─► M4┘      (M7 optional, requires approval)
```

M4 depends only on the API contract (M0) and can proceed in parallel with M2–M3, but as a didactic choice (frontend-first) it starts **after** the M3 checkpoint. The container runtime is Podman (D-012).

---

## M0 — Discovery, setup and contracts

**Goal:** a runnable project, a verified toolchain, contracts and baseline documentation.
**Agents/skills:** `api-contract` (for `API_CONTRACT.md`), `quality-gates` (checkpoint).

| ID | Task | Depends on | Priority | Status |
|---|---|---|---|---|
| M0-T1 | Repository and toolchain reconnaissance; record the outcomes (§1) | — | P0 | [x] |
| M0-T2 | Local `git init`, `.gitignore` (node, java, IDE, `.env*` except `.env.example`), `.gitattributes` | M0-T1 | P0 | [x] |
| M0-T3 | Scaffold `frontend/` with `create-vite` template **`react`** (JS); verify no TypeScript | M0-T1 | P0 | [x] |
| M0-T4 | ESLint (Vite flat config + react-hooks + react-refresh) and project-level Prettier; `lint`, `format` scripts | M0-T3 | P0 | [x] |
| M0-T5 | Vitest + RTL + user-event + jsdom; `src/test/setup.js`; `test`, `test:coverage` scripts; smoke test | M0-T3 | P0 | [x] |
| M0-T6 | Config: `.env.example` (`VITE_DATA_SOURCE=mock`, `VITE_API_BASE_URL=/api/v1`), `src/lib/config.js` with validation; Vite proxy `/api` → `:8080` prepared | M0-T3 | P0 | [x] |
| M0-T7 | `engines` + `.nvmrc` (recommended Node LTS) | M0-T3 | P1 | [x] |
| M0-T8 | `docs/API_CONTRACT.md` derived from spec §5–§6 (endpoints, DTOs, enums, errors, pagination, null semantics) | M0-T1 | P0 | [x] |
| M0-T9 | `docs/DECISIONS.md` (lightweight ADRs: JS vs TS, CSS Modules, TanStack Query, Recharts, Node version, mock adapter) | M0-T1 | P0 | [x] |
| M0-T10 | Root `README.md` (purpose, prerequisites, startup, mock/api modes, structure, docs links) + initial `docs/LEARNING_LOG.md` | M0-T3 | P0 | [x] |
| M0-T11 | Checkpoint: `npm run lint`, `npm test -- --run`, `npm run build`, `npm run dev` (verify HTTP 200 on :5173) | M0-T2…T10 | P0 | [x] |

**M0 acceptance criteria**
- [x] `frontend/` is a Vite React **JavaScript** app (no `.ts/.tsx` files, no `tsconfig`).
- [x] `npm run lint`, `npm test -- --run`, `npm run build` finish with exit code 0 (output recorded).
- [x] The dev server responds on `http://localhost:5173`.
- [x] `README.md`, `.gitignore`, `frontend/.env.example`, `docs/API_CONTRACT.md`, `docs/DECISIONS.md`, `docs/LEARNING_LOG.md` and this plan exist.
- [x] No secrets or real `.env` files committed.

---

## M1 — React fundamentals and design system (frontend first)

**Goal:** a presentable application shell, working routing, reusable UI primitives, a static dashboard with labeled demo data.
**Agents/skills:** `react-feature` skill for each component/page; `react-frontend` agent; `quality-reviewer` agent at the checkpoint.

| ID | Task | Depends on | Priority | Status |
|---|---|---|---|---|
| M1-T1 | Design tokens `styles/tokens.css` (spec §3 colors, spacing, typography, radius, shadow, breakpoint) + `global.css` (reset, visible focus, `prefers-reduced-motion`) | M0 | P0 | [x] |
| M1-T2 | Status domain: `lib/status.js` (single `UP/DEGRADED/DOWN/UNKNOWN` → label, tone, icon map) + `lib/formatters.js` (percentages, ms, locale dates, `N/A` for null) with unit tests | M0 | P0 | [x] |
| M1-T3 | UI primitives `components/ui/`: `Button`, `Card`, `StatusBadge`, `Badge`, `Input`, `Select`, `Spinner`, `Skeleton`, `LoadingState`, `ErrorState` (with retry), `EmptyState` — CSS Modules, documented props, accessibility | M1-T1, M1-T2 | P0 | [x] |
| M1-T4 | Layout `components/layout/`: `AppShell`, `Sidebar` (NavLink, collapsible on tablet/mobile), `Header` (app name, **"Demo data — simulated checks"** badge), `PageHeader` | M1-T3 | P0 | [x] |
| M1-T5 | Declarative `react-router` routing: `/`→`/dashboard`, `/dashboard`, `/monitors`, `/monitors/new`, `/monitors/:monitorId`, `/monitors/:monitorId/edit`, `/incidents`, `*` NotFound; meaningful placeholder pages for routes not yet implemented; document title per page | M1-T4 | P0 | [x] |
| M1-T6 | Deterministic demo dataset `services/mock/` (≥6 monitors, hourly checks over 7 days, 1 DEGRADED, 1 DOWN, 1 UNKNOWN, 1 open incident + ≥1 resolved) compliant with `API_CONTRACT.md`; pure aggregation functions (KPI, availability, nearest-rank p95, trend) with unit tests | M0-T8, M1-T2 | P0 | [x] |
| M1-T7 | Static dashboard: `KpiCard` + KPI grid, status summary, service status table, recent incidents, 24h/7d range selector (local state), lazy Recharts trend chart (brought forward from M2, see D-005) | M1-T3, M1-T5, M1-T6 | P0 | [x] |
| M1-T8 | Tests: `StatusBadge` (all states, text not just color), `KpiCard` (`N/A` for null), routing (redirect, NotFound, nav), main primitives, mock aggregations | M1-T3…T7 | P0 | [x] |
| M1-T9 | Learning log: JSX, components, props/children, composition, `map` + key, conditional rendering, `useState`, parallels with Angular; update `DECISIONS.md` | M1-T7 | P0 | [x] |
| M1-T10 | Checkpoint: lint/test/build, manual/visual responsive check (375px, desktop), `quality-reviewer` review | M1-T1…T9 | P0 | [x] |

**M1 acceptance criteria**
- [x] Working navigation on all spec §3 routes, including the `/` redirect and the 404 page.
- [x] **One** `StatusBadge` + one status map used everywhere; status conveyed with text/icon in addition to color.
- [x] The dashboard shows KPIs, state breakdown, service table and recent incidents from a deterministic dataset, with `N/A` for null metrics.
- [x] "Demo data — simulated checks" badge always visible; no external network requests.
- [x] Usable layout at ~375px and desktop; visible keyboard focus; accessible sidebar.
- [x] lint + test + build green; `LEARNING_LOG.md` updated.

---

## M2 — Dashboard and list with service mock adapter

**Agents/skills:** `react-feature`, `api-contract`.

| ID | Task | Depends on | Status |
|---|---|---|---|
| M2-T1 | `services/apiClient.js` (fetch, normalized ProblemDetail errors) + `dashboardApi`, `monitorsApi`, `incidentsApi` with adapter selection via `VITE_DATA_SOURCE` | M1 | [x] |
| M2-T2 | Async mock adapter (simulated latency, simulable errors) with the same contract as the API | M2-T1 | [x] |
| M2-T3 | TanStack Query: `QueryClientProvider`, `lib/queryKeys.js`, `useDashboardSummary(range)` | M2-T1 | [x] |
| M2-T4 | Dynamic dashboard via `useDashboardSummary` (`ResponseTimeChart` already exists from M1), range in URL (`useSearchParams`), loading/error states | M2-T3 | [x] |
| M2-T5 | `MonitorsPage`: search/status filter/pagination in URL search params, `DataTable`, loading/error/empty | M2-T3 | [x] |
| M2-T6 | `IncidentsPage`: list, status/severity, sorting, empty state | M2-T3 | [x] |
| M2-T7 | Tests with MSW/fixtures (range → correct request, filters, pagination, error + retry); mock/api shape compatibility test | M2-T4…T6 | [x] |
| M2-T8 | Learning log (`useEffect` vs derivations, custom Hook, server state vs UI state) | M2-T7 | [x] |

**M2 acceptance criteria:** fully working frontend without a backend; range and filter changes are reflected in the URL and the data; loading/error/empty states covered by tests; lint/test/build green.

## M3 — Monitor CRUD and detail (mock mode)

| ID | Task | Depends on | Status |
|---|---|---|---|
| M3-T1 | `lib/validation.js` (spec §5.1 rules) + controlled `MonitorForm`, inline errors, `aria-live` | M2 | [x] |
| M3-T2 | `MonitorFormPage` create/edit with `useMonitorMutations` (invalidations), submit disabling, data retention on error, server field errors | M3-T1 | [x] |
| M3-T3 | Accessible `Modal`/`ConfirmDialog` + archive; `Toast` (justified Context) | M2 | [x] |
| M3-T4 | `MonitorDetailPage`: status, target URL labeled "Simulated monitor; no outbound network requests", thresholds, latest checks, chart, related incidents, 404 | M2 | [x] |
| M3-T5 | (P1) Simulated "Run check" with explicit label | M3-T4 | [~] postponed (D-026) |
| M3-T6 | Unsaved-changes guard (where feasible) | M3-T2 | [x] |
| M3-T7 | Create/edit/archive/validation/error tests; Playwright mock-mode smoke if browsers can be installed | M3-T1…T5 | [x] without Playwright (D-026) |
| M3-T8 | Learning log (controlled forms, callback props, immutability, mutation) | M3-T7 | [x] |

**M3 acceptance criteria:** journeys J2, J3, J5 complete in mock mode; tests green; no calls to `targetUrl`.

## M4 — Spring Boot + PostgreSQL

**Prerequisites:** Podman with the machine started (`podman machine start`), `JAVA_HOME` → JDK 17. **Agent/skill:** `spring-api`, `api-contract`.

| ID | Task | Depends on | Status |
|---|---|---|---|
| M4-T1 | Scaffold Spring Boot 3.5.x (verified patch version), Maven Wrapper, `dev`/`test` profiles, Actuator, `compose.yaml` PostgreSQL 17 (`postgres:17-alpine`, started with `podman compose up -d`) | M0-T8 | [x] |
| M4-T2 | Flyway V1: `monitors`, `check_results`, `incidents`, constraints, indexes (`monitor_id, checked_at DESC`) | M4-T1 | [x] |
| M4-T3 | Entities, repositories, DTOs, mappers; `GlobalExceptionHandler` ProblemDetail + `fieldErrors` | M4-T2 | [x] |
| M4-T4 | `MonitorService` CRUD/archive/pagination/filters; `StatusService` (stale = 3×interval) with `Clock` | M4-T3 | [x] |
| M4-T5 | `DashboardService` (KPI, availability, error rate, avg, nearest-rank p95, hourly/daily UTC trend) | M4-T4 | [x] |
| M4-T6 | Incidents: non-DOWN→DOWN transitions, no duplicates, resolution; list endpoint | M4-T4 | [x] |
| M4-T7 | Deterministic idempotent seeder; (P1) `POST /checks/simulate` | M4-T6 | [x] |
| M4-T8 | Tests: service units, MockMvc (validation, 404, paging, errors), Testcontainers on Podman (`DOCKER_HOST` fallback, see D-012) | M4-T3…T7 | [x] |

**M4 acceptance criteria:** `./mvnw verify` green; §6 endpoints working via curl on a local DB; no outbound HTTP calls. ✅ Verified (see M4 notes).

## M5 — Frontend/backend integration

| ID | Task | Depends on | Status |
|---|---|---|---|
| M5-T1 | Real API adapter, Vite proxy, dev CORS restricted to `localhost:5173` | M3, M4 | [x] |
| M5-T2 | `VITE_DATA_SOURCE=api` with no changes to pages/components; verification of all flows | M5-T1 | [~] verified via live tests and DevTools (dashboard); write flows still to be tried manually |
| M5-T3 | Contract alignment (docs, fixtures, DTOs, tests) | M5-T2 | [x] live test `liveApi.test.js` |
| M5-T4 | "Run simulated check" button (Phase C of the simplification plan) | M5-T2 | [x] |

**M5 acceptance criteria:** full-stack demo with REST requests visible in DevTools; both modes working.

## M6 — Quality, evidence, handover

| ID | Task | Depends on | Status |
|---|---|---|---|
| M6-T1 | a11y/responsive audit; Playwright E2E | M5 | [x] |
| M6-T2 | `.github/workflows/ci.yml` (frontend lint/test/build, backend `./mvnw verify`) | M5 | [x] |
| M6-T3 | `ARCHITECTURE.md`, `RUNBOOK.md`, `DEMO_SCRIPT.md`, `ANNUAL_GOAL_EVIDENCE.md` (Coursera: external/pending) | M5 | [x] |
| M6-T4 | Final `quality-reviewer` + `quality-gates` review | M6-T1…T3 | [x] |

**M6 acceptance criteria:** Definition of Done from spec §10 fully checked off.

## M7 — ⏸ Optional (requires explicit approval)

Real allowlisted HTTP probe with all the SSRF controls from spec §9, scheduler, CSV export, auth. **Not planned in detail.**

---

## 5. Verification commands (frontend)

```powershell
cd frontend
npm ci
npm run lint
npm test -- --run
npm run test:coverage
npm run build
npm run dev   # http://localhost:5173
```

## 6. Progress log

| Date | Milestone | Outcome | Notes |
|---|---|---|---|
| 2026-10-30 | Plan | Created | Awaiting approval |
| 2026-10-30 | Plan | Approved | Approved by the user, with a local `git init` (no remote) |
| 2026-10-30 | M0 | ✅ Completed | Vite 8 + React 19 (JS). Results: `npm run lint` exit 0; `npm run format:check` ok; `npm run build` exit 0 (main chunk 289 kB, lazy chart chunk 366 kB); `npm run dev` → HTTP 200 on `/`, `/dashboard`, `/incidents`. No `.ts/.tsx`/`tsconfig` files |
| 2026-10-30 | M1 | ✅ Completed | `npx vitest run`: **73/73** tests, 10 files. `npm run test:coverage`: statements 97%, branches 87%. Visual check with headless Edge at 1366px and 375px (iframe), Recharts chart rendered. `grep` confirms no `fetch`/`axios`/`XMLHttpRequest` in `src/` |
| 2026-10-30 | M1-T10 review | ✅ SHIP | `quality-reviewer` (code-review): 0 blocker/high, 1 medium, 3 low, all resolved: (1) 7d labels in UTC + tooltip with date (D-014); (2) tests for `recentIncidents`, tie-break and null metrics; (3) focus handling in the mobile drawer, with tests; (4) M1-T10 marked as completed only after the review |
| 2026-10-30 | M2 | ✅ Completed | `npx vitest run`: **130/130** tests, 16 files (MSW for `apiClient` and for the mock/api contract test). `npm run test:coverage`: statements 95.4%, branches 90.3%. `npm run lint` exit 0, `prettier --check` ok, `npm run build` ok (main chunk 341 kB / 107 kB gzip, lazy chart chunk 366 kB). Visual check with headless Edge of `/dashboard?range=7d`, `/monitors?size=5&page=2`, `/incidents?status=OPEN` |
| 2026-10-30 | M2 review | ✅ resolved | `quality-reviewer` (code-review): 1 medium, 2 low, all resolved with tests: (1) the dashboard "Service status" table now follows the same 60 s polling as the KPIs; (2) a shared `StaleDataAlert` shows the "could not be refreshed" warning in **all** branches with stale data (empty state, service table, monitor detail); (3) `?page=` beyond the limit of a Java `int` falls back to page 1 instead of generating a 400 with no way out |
| 2026-10-30 | M3 | ✅ Completed | `npx vitest run`: **167/167** tests, 20 files. `npm run test:coverage`: statements 95.6%, branches 90.2%. `npm run lint` exit 0, `npm run build` ok (detail chart chunk 5 kB, shared `LineChart` 352 kB lazy). Visual check with headless Edge of `/monitors/new` and `/monitors/:id` (chart, checks, incidents). Archive/edit/create covered by page tests |
| 2026-10-30 | M3 review | ✅ resolved | `code-review`: 1 medium, resolved with a test: after a name change, the incident queries (which contain `monitorName`) are also invalidated, not just lists and the dashboard |
| 2026-12-06 | M4 | ✅ Completed | `mvnw verify`: **19/19** tests (including 6 integration tests on PostgreSQL 17 via Testcontainers/Podman). `curl` smoke ok on the compose DB. Changes not committed (left to the user) |

**M1 notes**
- `MonitorsPage` and `IncidentsPage` are **read-only previews**. Filters, pagination and loading/error states arrive in M2 with the service layer.
- In M1 there is no "refresh" button in the header, because there is no fetching yet. It will arrive with TanStack Query (M2).
- (superseded in M3) `/monitors/new` and edit were placeholders; an unknown id shows "Monitor not found".
- Known limitations: on mobile the tables scroll horizontally (a card layout is planned in M6 if needed); headless Edge does not go below a ~500px window, so the 375px check was done via an iframe.

**M2 notes**
- Dependencies added: `@tanstack/react-query` 5 (runtime), `msw` 2 (dev, tests only).
- Contract updated: `sort` parameter for `/incidents`, clarifications C8–C10 (`API_CONTRACT.md` §7). Decisions D-015…D-020.
- To see loading/error states in dev: `VITE_MOCK_LATENCY_MS=1500` and/or `VITE_MOCK_FAILURE_RATE=0.5` in `frontend/.env.local`.
- Extra work compared to the plan: page-level `ErrorBoundary` (D-020), which emerged from the visual check.
- Development note: start **only one** `npm run dev` at a time. A second server re-optimizes `node_modules/.vite` and the first
  responds `504 Outdated Optimize Dep` to lazy chunks (in that case just restart it).

**M3 notes**
- New reusable components: `Textarea`, `Checkbox`, `Modal`, `ConfirmDialog`, `ToastProvider`/`useToast`; domain: `MonitorForm`,
  `MonitorActivity` (checks + incidents), `CheckResponseLineChart` (lazy). Decisions D-021…D-026, contract C11–C13.
- Known limitations: the unsaved-changes guard does not block internal links (D-024); "Run check" postponed (D-026); demo data resets on reload.

**M4 notes**
- Backend in `backend/` (Spring Boot 3.5.16, Java 17, Maven Wrapper), PostgreSQL 17 DB with `compose.yaml` via Podman. Decisions D-027…D-033.
- Results: `mvnw verify` → **19 green tests** (unit: validator, metrics, status/incident rules; integration with Testcontainers on Podman:
  health, consistent dashboard, CRUD, PATCH, simulate, ProblemDetail errors, filters and pagination). Smoke test with `curl` on the compose DB:
  `/api/v1/health` → `{"status":"UP"}`, monitor list (7 total, 6 active in the dashboard) and 400 with `fieldErrors`. No outbound requests.
- Backend demo data = same scenarios as the mock (dashboard: 6 active monitors, 3 UP / 1 DEGRADED / 1 DOWN / 1 UNKNOWN).
- Self-contained build: Maven Central via `backend/.mvn/maven.config` (D-033), no Nexus.
- Not done: separate `@WebMvcTest` tests (validation/404/pagination are covered by the MockMvc integration tests); no commits
  (the user performs them).

| 2026-12-06 | M5 (Phases A–C of the simplification plan) | 🔄 In progress | Branch `simplify-react-basics`. Frontend: lint ok, **173 tests** ok (+2 opt-in live), build ok. Live tests against the real backend: same fields as the mock, create/update/archive, 400/404, `runCheck` (201) and 409 on a paused monitor. New "Run simulated check" button (mock and API). Manual browser test of the write flows still missing |

**M5 notes**
- `frontend/.env.local` (git-ignored) with `VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080`; `npm run dev` must be restarted.
- Unit tests force `VITE_DATA_SOURCE=mock` in `vite.config.js` (`test.env`): otherwise `.env.local` would make the tests use the real API (D-034).
- Opt-in live test: `$env:VITE_API_BASE_URL='http://localhost:8080/api/v1'; npx vitest run src/services/api/liveApi.test.js` (backend running).
- After seeding, monitors become `UNKNOWN` (last check older than 3 × interval, no scheduler): the "Run simulated check" button brings them back to UP/DEGRADED/DOWN (D-035).
- **Phase D:** TanStack Query replaced by `useFetch`/`useAction`/`RefreshContext` (D-036). Frontend: lint ok, **178 tests** ok (+3 opt-in live), build ok (main chunk 327 kB, was 363 kB). The "after a change, dashboard/lists/incidents are re-read" flow now works because each page re-reads its data on mount.

- **Phase E:** added `docs/DEMO_SCRIPT.md` (~5 min demo) and `docs/REACT_LEARNING_NOTES.md`; README with known limitations and evidence (Coursera certificate obtained, proof external to the repository); section in the LEARNING_LOG.

**Next step:** M6 completed (E2E 10/10, axe WCAG2 A/AA at 375/1366px, CI written, ARCHITECTURE/RUNBOOK/ANNUAL_GOAL_EVIDENCE, review with fixes to `useFetch`, D-037). Left to the user: manual verification in API mode, commit/push and the first CI run on GitHub.
