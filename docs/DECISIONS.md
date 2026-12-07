# Decision Log (lightweight ADRs)

Format: context → decision → consequences. Status: ✅ accepted · 🔄 to be reviewed · ⏳ open.

| ID | Title | Status | Milestone |
|---|---|---|---|
| D-001 | JavaScript + JSX, no TypeScript | ✅ | M0 |
| D-002 | Vite 8 + React JS template, ESLint instead of oxlint | ✅ | M0 |
| D-003 | CSS Modules + design tokens as CSS custom properties | ✅ | M0/M1 |
| D-004 | React Router 7+ in declarative mode (`react-router`) | ✅ | M1 |
| D-005 | Recharts pulled forward to M1, lazy-loaded | ✅ | M1 |
| D-006 | Deterministic demo dataset + pure domain rules | ✅ | M1 |
| D-007 | In M1 the range state is `useState`; in M2 it moves to the URL | 🔄 | M1 → M2 |
| D-008 | `VITE_DATA_SOURCE` accepts only `mock` until M5 | 🔄 | M0 → M5 |
| D-009 | Inline SVG icons, no icon library | ✅ | M1 |
| D-010 | Vitest + Testing Library + jsdom; globals disabled | ✅ | M0 |
| D-011 | Node 25 in use, Node 24 LTS recommended | ⏳ | M0 |
| D-012 | Podman instead of Docker for PostgreSQL (Compose + Testcontainers) | ✅ | M4 |
| D-013 | Local Git, no remote and no push | ✅ | M0 |
| D-014 | 7d bucket labels in UTC days; tooltip with full date | ✅ | M1 |

---

### D-001 — JavaScript + JSX, no TypeScript
- **Context:** the spec (§4) requires JavaScript + JSX. The goal is to learn React, not the type system.
- **Decision:** `.js`/`.jsx` files. DTO shapes are documented in `docs/API_CONTRACT.md` and in the JSDoc of public functions.
- **Consequences:** less compile-time safety. Unit tests on the domain rules and ESLint make up for it.

### D-002 — Vite 8 + React JS template, ESLint instead of oxlint
- **Context:** `create-vite@9` generates a React template that uses **oxlint**. The spec requires ESLint + Prettier.
  Practical note: `npm create vite@latest frontend -- --template react` ignored the flag and produced a vanilla TypeScript template.
- **Decision:** scaffold with `npx create-vite@9.3.3 frontend --template react --no-interactive`. oxlint was removed
  and replaced by ESLint 10 (flat config) with `@eslint/js`, `eslint-plugin-react-hooks` (`recommended` preset, which includes the React Compiler rules, for example render purity) and `eslint-plugin-react-refresh`, plus `eslint-config-prettier`.
- **Consequences:** linting is slower than with oxlint, but the tool is the one required and the Hooks rules are complete.

### D-003 — CSS Modules + design tokens
- **Context:** we need per-component isolated styling and visual consistency without adding libraries.
- **Decision:** `src/styles/tokens.css` defines colors, spacing, typography, radii and layout as custom properties. Each component has its own `*.module.css`.
  No CSS-in-JS and no Tailwind.
- **Consequences:** class names are local (similar to `ViewEncapsulation` in Angular). Themes are possible by redefining the tokens. In tests, class names are not hashed (`classNameStrategy: 'non-scoped'`).

### D-004 — React Router in declarative mode
- **Context:** React Router 7+ offers three modes (declarative, data, framework).
- **Decision:** **declarative** mode (`BrowserRouter`, `Routes`, `Route`, `Outlet`, `NavLink`), importing from `react-router`.
  Data loading remains the job of TanStack Query (M2), not of the router loaders.
- **Consequences:** simpler API to learn. A single library manages server state.

### D-005 — Recharts pulled forward to M1, lazy-loaded
- **Context:** the plan scheduled charts for M2, but the M1 dashboard (realistic static data) is more effective with the trend.
  The first build produced a ~650 kB chunk with a warning.
- **Decision:** Recharts entered in M1. The chart component is loaded with `React.lazy` + `Suspense`, and the fallback is a skeleton.
- **Consequences:** main chunk ~289 kB, chart chunk ~366 kB loaded on demand, no warning. The chart always has
  a text summary (`figcaption`) for accessibility. In tests, chart contents must be looked up with `findBy*`.

### D-006 — Deterministic demo dataset + pure domain rules
- **Context:** the spec forbids fake "live" data and requires simulated data to always be labeled, and tests to be based on a single consistent dataset.
- **Decision:** `services/mock/demoDataset.js` generates the checks with a seeded PRNG (`mulberry32`, seed `20261030`)
  anchored to the load instant. The scenarios are fixed: one resolved incident, one degraded service, one open
  incident, one stale monitor (`UNKNOWN`) and one paused. The rules (status, KPIs, P95, trend, incidents) are pure functions in `domain.js`, which the M4 backend must replicate.
- **Consequences:** the numbers are stable and verifiable. The dataset makes no network requests. The frontend always shows "Demo data — simulated checks".

### D-007 — Range state with `useState` in M1
- **Context:** the spec asks for filter state in the URL (M2).
- **Decision:** in M1 the 24h/7d selector uses local `useState`, which is simpler and better for learning. In M2 it will move to `useSearchParams`.
- **Consequences:** in M1 the range does not survive a refresh and cannot be shared via a link. This is a known and accepted limitation.

### D-008 — `VITE_DATA_SOURCE` limited to `mock`
- **Decision:** `lib/config.js` accepts only `mock`. Any other value produces a `console.warn` and falls back to `mock`. The `api` adapter will arrive in M5.
- **Consequences:** "API mode" cannot be declared without a real backend.

### D-009 — Inline SVG icons
- **Decision:** `components/ui/Icon.jsx` contains a small set of SVG paths (Lucide style, hand-drawn), with `aria-hidden`.
- **Consequences:** no additional dependency. The set must be extended by hand when needed.

### D-010 — Test stack
- **Decision:** Vitest 4 (resolved from npm), jsdom, Testing Library, jest-dom (`@testing-library/jest-dom/vitest`), user-event.
  Globals are disabled: imports come from `vitest` and cleanup is registered in `src/test/setup.js`. The setup includes a `ResizeObserver` stub for Recharts.
- **Consequences:** tests are explicit and readable. Queries follow the Testing Library priorities (accessible roles first).

### D-011 — Node version ⏳
- **Context:** the machine has Node 25.1.0 installed, which is not LTS.
- **Decision:** `.nvmrc` = `24` and `engines.node >= 20.19.0`, the Vite 8 requirement. Lint, tests and build are verified on Node 25.
- **Action:** install Node 24 LTS before M6 and re-verify. CI will use Node 24.

### D-012 — Podman instead of Docker
- **Context:** the spec (§4) asks for PostgreSQL 16+ with Docker Compose and, if possible, Testcontainers. Docker is not installed, but
  **Podman 5.8.3** is, with the WSL machine `podman-machine-default` (rootful) running.
- **Verification (2026-10-30):** `podman run postgres:17-alpine` → `pg_isready` ok, `PostgreSQL 17.10`, published port reachable
  from Windows. `podman compose` works through the `docker-compose` v5.1.1 provider. The Docker-compatible pipe
  `\\.\pipe\docker_engine` exists, so Testcontainers should work (to be confirmed in M4-T8).
- **Decision:** use Podman. `compose.yaml` stays standard (works with Docker and Podman) and uses `postgres:17-alpine`, already available
  locally (satisfies "16+"). Command: `podman compose up -d`. Lighter alternatives (H2/embedded PostgreSQL) are rejected
  because they would make SQL and Flyway migrations diverge from the real database.
- **Fallback:** if Testcontainers does not recognize Podman, set `DOCKER_HOST=npipe:////./pipe/podman-machine-default` and
  `TESTCONTAINERS_RYUK_DISABLED=true`. Unit tests remain independent of containers anyway (spec §10).
- **Other M4 prerequisite:** `JAVA_HOME` must point to JDK 17.

### D-013 — Local-only Git
- **Decision:** the user approved a local `git init`. No remote, no push (spec §12).

### D-014 — Chart time labels
- **Context:** daily buckets are **UTC** days (spec §5.4). The `quality-reviewer` review found that, when formatted
  in the browser's time zone, labels west of UTC showed the previous day. Also, in the 24h range the first and last
  buckets (both partial) had the same hour label.
- **Decision:** for `7d` the labels are always in UTC and the description says "daily buckets, UTC days"; for `24h`
  the axis shows local time. The tooltip always shows the full date (`formatBucketTooltip`).
- **Consequences:** no ambiguity. A test covers the `America/New_York` case.

### D-015 — Service layer with two adapters (`mock` | `api`) already in M2
- **Context:** the spec requires that the UI not know the data source and that the mock honor the API contract.
- **Decision:** `services/index.js` picks the adapter based on `VITE_DATA_SOURCE` and exports `dashboardApi`, `monitorsApi`,
  `incidentsApi`. The `api` adapter (`apiClient` with `fetch` + `ProblemDetail` → `ApiError`) is also implemented in M2.
- **Verification:** `services/contract.test.js` runs the same calls on both adapters (the `api` one against MSW handlers that respond
  with the mock's output) and compares response shape, parameters sent and error statuses. End-to-end verification
  with the real backend is in M5.
- **Consequences:** in M5 it will be enough to change `VITE_DATA_SOURCE`; components and hooks do not change.

### D-016 — In-process mock, MSW only in tests
- **Alternatives:** (a) MSW in the browser (service worker) in dev too; (b) in-process mock adapter.
- **Decision:** (b). The mock adapter is a normal async function with abortable latency (`VITE_MOCK_LATENCY_MS`) and simulable
  503 errors (`VITE_MOCK_FAILURE_RATE`). MSW intercepts `fetch` **only in Vitest** (`onUnhandledRequest: 'error'`).
- **Rationale:** no service worker to register and no files in `public/`, simpler debugging, no network requests in the demo.
  `onUnhandledRequest: 'error'` makes tests fail if an unexpected request is sent (a "no outgoing requests" safeguard).

### D-017 — Filter and pagination state lives in the URL
- **Decision:** `range`, `search`, `status`, `sort`, `page` and `size` are search params (`useSearchParams`). Default values
  are removed from the URL (`/dashboard` instead of `/dashboard?range=24h`). The page in the URL starts at **1**, the API's at **0**:
  the conversion happens in a single place (`toMonitorsQuery` / `toIncidentsQuery`). Invalid values in the URL are ignored
  and replaced by the default (no crash on hand-edited URLs). Changing a filter resets to page 1.
- **Consequences:** shareable links and a consistent "back" button; no state duplicated between the URL and `useState`.

### D-018 — Search on submit, no debounce
- **Decision:** the search box is local state (a draft) and becomes a URL filter only on Enter or via the "Search" button.
  When the URL changes from outside (e.g. "Clear filters"), the form resets with `key={filters.search}`, without `useEffect`.
- **Rationale:** no timers or effects to explain, no history entry for every key pressed. A debounce can be added
  if needed, but with small datasets it brings no benefit.

### D-019 — Refresh: 60 s polling + Refresh button
- **Decision:** the dashboard uses `refetchInterval: 60_000` (spec: 30–60 s), which TanStack Query pauses when the tab is not visible.
  The "Refresh" button in the header invalidates all queries (`invalidateQueries()`) and shows "Refreshing…" via `useIsFetching`.
  `staleTime` = 30 s; retry at most once and only for network or 5xx errors (`isRetryableError`), never for 4xx.
- **Errors during a refresh:** if previous data exists it stays visible with a warning (`StaleDataAlert`, with "Try again"), in every
  branch that shows it, empty states included; a full-page `ErrorState` appears only when there is nothing to show.
  The dashboard's "Service status" table (a separate query) also uses the same polling interval as the KPIs.

### D-020 — Error boundary around pages
- **Context:** during visual verification a lazy chunk that could not be downloaded (Vite cache invalidated by a second dev server)
  turned the page completely white, because an unhandled render error unmounts the whole React tree.
- **Decision:** `ErrorBoundary` (class component, in `components/ui`) wraps the `<Outlet />` of `AppShell`, with an `ErrorState`
  "This page failed to load" and a "Reload page" button. Sidebar and header remain usable, and the `resetKey` (pathname)
  restores the UI when the page changes.

### D-021 — Shared validation in `lib/validation.js`
- **Decision:** the spec §5.1 rules are pure functions (`validateMonitor`) used both by the form (immediate feedback) and by the mock
  backend (`monitorMutations.js`), which always re-runs them: the client check is a convenience, never a guarantee.
  The Spring backend (M4) will replicate the same rules and the same messages.

### D-022 — Form state: `useState` + derived errors
- **Decision:** values live in `useState` (strings, as in `<input>`s); client errors are **derived** on every render from
  `validateMonitor(values)` and shown only after blur or the first submit. Server errors (`fieldErrors`) are instead state,
  so typed values survive a failed save (J5) and a field's error disappears as soon as it is edited.
- **Rejected alternatives:** a form library (react-hook-form): it would hide the very concepts to be learned.

### D-023 — Toast with Context; Modal with portal
- **Decision:** `ToastProvider` + `useToast()` is the app's only use of Context: any component must be able to announce
  "saved" without passing callbacks through intermediaries. `aria-live="polite"` region (without `role="status"`, which would be confused with spinners).
  `Modal` is a `div role="dialog" aria-modal` rendered with `createPortal`, with initial focus, Tab trap, Escape,
  backdrop click and focus restoration: `<dialog>.showModal()` is not implemented in jsdom and therefore not testable.
  `ConfirmDialog` puts focus on **Cancel** (destructive actions).

### D-024 — Limited unsaved-changes guard
- **Context:** React Router's `useBlocker` requires a data router (`createBrowserRouter`); the app uses `<BrowserRouter>`.
- **Decision:** `beforeunload` (close/reload) + `ConfirmDialog` on the Cancel button when the form is modified. Navigation
  through internal links is **not** blocked. Migrating to a data router is possible but out of scope (M6).

### D-025 — Archive semantics and invalidations
- **Decision:** archive = soft delete (C12). After create/update/archive the monitor lists and dashboard are invalidated; after update the
  detail is written with `setQueryData`; after archive the detail and checks are removed from the cache (avoids a visible 404) and the
  incidents are invalidated. Each section of the detail (checks, incidents) has its own query and error states.

### D-026 — Deferred: "Run check" (M3-T5) and Playwright smoke
- **"Run check" (P1):** generating a check would change the derived status and the incidents, whose ids are derived from the checks; it requires a
  persistent incident model (M4). Deferred with no impact on the acceptance criteria.
- **Playwright:** not installed; visual verification is done with headless Edge (screenshots) plus the RTL/MSW tests.

### D-027 — Spring Boot 3.5.16 (not 4.x)
- **Context:** Spring Initializr currently offers only Boot 4.x; the spec (§4) asks for 3.5.x unless there are strong reasons.
- **Decision:** `spring-boot-starter-parent` **3.5.16** (latest 3.5 patch on Maven Central), Java 17, Maven Wrapper. No strong reason for 4.x.

### D-028 — Schema only via Flyway; a single open incident guaranteed by the DB
- **Decision:** `V1__create_schema.sql` with CHECK constraints that mirror the validation and a partial unique index
  `ux_incidents_one_open_per_monitor (monitor_id) WHERE resolved_at IS NULL`. Hibernate runs with `ddl-auto=validate` (it does not generate the schema).
  Entities use a plain `UUID monitorId` (no `@ManyToOne`): fewer hidden queries (N+1) and explicit DTOs. Tables are always `public.`.

### D-029 — Derived status filtered in memory
- **Context:** `currentStatus` is not stored (it depends on `now` and on the interval).
- **Decision:** `GET /monitors` loads the filtered monitors (`search`, `enabled`), runs a single query for each one's latest check
  (`max(checked_at)` subquery, tie → lowest id) and filters/paginates in memory. Adequate for the MVP volume; with thousands of monitors
  a view or a materialized column would be needed.

### D-030 — Manual validation and PATCH semantics
- **Decision:** `MonitorValidator` uses no annotations, so the messages match those of the frontend. PATCH validates the **merged**
  result but reports only the modified fields (plus `timeoutMs` if the threshold changes). Unknown fields → 400 "This field is not
  supported." (`fail-on-unknown-properties`); `mode` other than `SIMULATED` → 422; `accept-float-as-int=false` to reject `1.5`.
  `null` in PATCH = field not sent; `description: ""` clears it.

### D-031 — `POST /monitors/{id}/checks/simulate` and `CheckSimulator`
- **Decision:** generates a SIMULATED check with an injected `RandomGenerator` (≈5% timeout, 5% HTTP error, 15% slow) and applies
  `IncidentRules` (opens/resolves). Disabled monitor → 409. It never makes HTTP requests to `targetUrl`. This also closes D-026 on the backend side;
  the "Run check" button in the UI remains for M5/M6.

### D-032 — Idempotent demo seeder
- **Decision:** `DemoDataSeeder` (active with `app.seed.enabled`, default true in dev) loads 7 monitors like the frontend mock only if the table
  is empty. Monitor/check UUIDs are derived from the name (stable); the series are deterministic (`Random` with a seed). Incident ids
  are random. Integration tests use the seed to have realistic data.

### D-033 — Maven build only from Maven Central (automatic)
- **Context:** Maven's **global** `settings.xml` (`conf/settings.xml`) maps everything to the corporate Nexus, which is not reachable without a VPN.
- **Decision:** optional file `backend/.mvn/settings-central.xml` (empty, Maven Central only) to be passed **both** as `-s` and as `-gs`.
  The user's global settings are not modified. With the VPN active, the regular `mvnw` is used.
- **Tests and Podman:** Testcontainers works with Podman without `DOCKER_HOST` (compatible pipe); `TESTCONTAINERS_RYUK_DISABLED=true` as a precaution.

### D-036 — TanStack Query replaced by `useFetch` / `useAction` (Phase D of the simplification)
- **Context:** the project exists to learn React fundamentals; TanStack Query's cache, keys and invalidations hid `useState`/`useEffect`.
- **Decision:** `src/hooks/useFetch.js` (useState + useEffect + `AbortController`, same result shape: `data`, `error`, `isPending`, `isError`, `isUpdating`, `refetch`),
  `useAction.js` for POST/PATCH/DELETE and a `RefreshContext` (a counter incremented by the header's "Refresh" button and after "Run simulated check").
  The 60 s dashboard polling is removed (Refresh is used instead). No automatic cache or retries: each page re-reads its data when it opens. `@tanstack/react-query` and `queryKeys`/`queryClient` are removed.
- **Unchanged:** design, routes, filters in the URL (`useSearchParams`), presentational components, `MonitorForm` (already a single `values` state and a `setField`), services and adapters. The earlier D-0xx entries about TanStack remain as history.

### D-034 — Tests always use the mock, even with `.env.local` in `api` mode
- **Context:** Vite loads `.env.local` in `test` mode too: with `VITE_DATA_SOURCE=api` the page tests called the real backend.
- **Decision:** `vite.config.js` sets `test.env.VITE_DATA_SOURCE = 'mock'`. Tests against the real backend are separate and opt-in (`liveApi.test.js`, skipped without an absolute `VITE_API_BASE_URL`).

### D-035 — "Run simulated check" in both modes
- **Decision:** `monitors.runCheck(id)` exists in `apiAdapter` (`POST /monitors/{id}/checks/simulate`) and in `mockAdapter` (`runSimulatedCheck`: adds a SIMULATED check, re-derives the incidents, 409 if the monitor is paused). No requests to `targetUrl`.
  The button in `MonitorDetailPage` is disabled while running/paused, shows `Running…` and, when the call finishes, invalidates detail, checks, lists, incidents and dashboard. Closes D-026.
## D-037 — E2E in mock mode on Edge with vite preview (M6)

- **Decision:** Playwright uses the `msedge` channel (no browser download), mock data with no latency/errors, a `vite build` + `vite preview` server on port 5199 so as not to touch the dev server.
- **a11y checks:** axe (WCAG 2 A/AA) and no horizontal overflow at 1366px and 375px on dashboard, monitors, incidents, new monitor.
- **Fix that emerged:** `--color-success` from #13804a to #0f6e3f (contrast 4.39 → >5:1 on UP badges).


## D-038 — The Vite proxy does not forward the Origin header

- **Problem:** with the dev server on a port other than 5173 (e.g. 5174), POST/PATCH/DELETE requests to Spring received 403 `Invalid CORS request` (GETs pass because they have no Origin).
- **Decision:** the proxy removes `Origin` (the browser call is same-origin). The backend CORS stays limited to `http://localhost:5173`, with no wildcard.

**Update (D-033):** the project is 100% self-contained: `backend/.mvn/maven.config` automatically passes `-s`/`-gs` pointing to an empty settings file, so no corporate mirror or Nexus is ever used. Verified with an empty local repository: all dependencies resolved from `central`.
