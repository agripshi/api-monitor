# API Monitor

Web dashboard for monitoring the health of APIs (UP / DEGRADED / DOWN / UNKNOWN), with KPIs, response-time trends
and incidents. It is a full-stack **React.js** learning project (React + Spring Boot + PostgreSQL).

> ⚠️ **Simulated data.** In **mock mode** the checks are **generated locally** from a deterministic demo dataset; in
> **API mode** the backend generates them (pseudo-random values via "Run simulated check", demo seed) and stores them in PostgreSQL,
> always marked `SIMULATED`. In both cases the application **makes no network requests** to the monitors' URLs, and the interface always
> states this with the badge "Demo data — simulated checks".

## Status

| Milestone | Content | Status |
|---|---|---|
| M0 | Setup, tooling, API contract, plan | ✅ |
| M1 | Shell, routing, design system, static dashboard | ✅ |
| M2 | Service layer + async mock adapter, filters in the URL (TanStack Query removed in Phase D, D-036) | ✅ |
| M3 | Monitor CRUD (form, validation, archiving), detail view with checks, chart and incidents, in mock mode | ✅ |
| M4 | Spring Boot + PostgreSQL backend (Podman), REST API, SIMULATED demo seed, tests with Testcontainers | ✅ |
| M5 | Frontend/backend integration (adapter, proxy, "Run simulated check") and React simplification (D-034…D-036) | ✅ (manual verification in API mode to be done by the user) |
| M6 | Playwright E2E + a11y, CI, architecture, runbook, evidence | ✅ |

Details in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

## Prerequisites

- **Node.js** ≥ 20.19 (**24 LTS** recommended, see `frontend/.nvmrc`) and npm ≥ 10
- For M4 and later: JDK 17, Maven 3.9+, a container runtime for PostgreSQL: **Podman** (used in this project) or Docker

## Starting the backend (M4)

```powershell
podman compose up -d db                         # PostgreSQL 17 on 127.0.0.1:5432 (with Docker: docker compose up -d db)
cd backend
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-17.0.20.1'   # JDK 17 is required
.\mvnw.cmd spring-boot:run                      # http://localhost:8080/api/v1/health
.\mvnw.cmd verify                               # unit + integration (Testcontainers, uses Podman/Docker)
```

On first start the seeder loads 7 **SIMULATED** monitors (`SEED_ENABLED=false` to disable it). No request is ever sent to
the `targetUrl` values. Maven uses **Maven Central only**: `backend/.mvn/maven.config` ignores any local or corporate-network
`settings.xml` (D-033), so no VPN or flags are needed. With Podman you may need
`$env:TESTCONTAINERS_RYUK_DISABLED='true'` for the tests.

## Quick start (frontend, mock mode)

```powershell
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Optional configuration: copy `frontend/.env.example` to `frontend/.env.local`.

**Full-stack mode (real API):** with the DB and backend running (section above), create `frontend/.env.local` with
`VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080` and restart `npm run dev`.
In DevTools → Network the calls go to `/api/v1/...`. Monitors become `UNKNOWN` if they have no recent checks: use
**Run simulated check** in the monitor detail. To go back to the mock, remove `VITE_DATA_SOURCE` from `.env.local`.

| Variable | Default | Description |
|---|---|---|
| `VITE_DATA_SOURCE` | `mock` | Data source: `mock` (simulated data, no backend) or `api` (REST API, backend from M4/M5) |
| `VITE_MOCK_LATENCY_MS` | `400` | Mock only: simulated latency in ms (0–10000; `0` in tests) |
| `VITE_MOCK_FAILURE_RATE` | `0` | Mock only: share of calls that fail with a simulated 503 (0–1), useful for seeing the error states |
| `VITE_API_BASE_URL` | `/api/v1` | API base URL (used from M5) |
| `DEV_PORT` | `5173` | Dev server port (read only by Vite, not exposed to the browser) |
| `API_PROXY_TARGET` | `http://localhost:8080` | Target of the `/api` proxy in development |

## Scripts (`frontend/` folder)

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serves the production build |
| `npm run lint` | ESLint (React Hooks rules included) |
| `npm run format` / `format:check` | Prettier |
| `npm test` | Vitest in watch mode (`npm test -- --run` for a single run) |
| `npm run test:coverage` | Tests with coverage report |

## Structure

```text
api-monitor/
├─ API_MONITOR_MASTER_SPEC.md   # specification (source of truth)
├─ AGENTS.md                    # rules for AI agents
├─ .github/agents, .github/skills
├─ docs/
│  ├─ IMPLEMENTATION_PLAN.md    # milestones, tasks, status
│  ├─ API_CONTRACT.md           # REST v1 contract + domain rules
│  ├─ DECISIONS.md              # technical decisions
│  └─ LEARNING_LOG.md           # React concepts applied
└─ frontend/
   └─ src/
      ├─ app/                   # App, route table, system pages (404)
      ├─ components/
      │  ├─ ui/                 # design system: Button, Card, StatusBadge, DataTable, states…
      │  └─ layout/             # AppShell, Sidebar, Header, PageHeader
      ├─ features/              # dashboard, monitors, incidents (pages + components + hooks)
      ├─ hooks/                 # useFetch (read), useAction (write), RefreshProvider, useDocumentTitle
      ├─ lib/                   # config, URL parameters, formatters, time ranges, validation
      ├─ services/              # data adapters: mock/ (demo dataset + domain rules) and api/ (fetch + ProblemDetail)
      ├─ styles/                # design tokens + global styles
      └─ test/                  # test setup and helpers
```

## Pages

| Route | Content |
|---|---|
| `/dashboard` | KPIs, response-time trend (`?range=24h\|7d`), breakdown by status, services table, recent incidents; refreshes with the Refresh button |
| `/monitors` | Monitor list with search, status filter and pagination in the URL (`?search=&status=&page=&size=`) |
| `/monitors/:id` | Configuration, latest checks, response-time chart, related incidents, edit and archive (with confirmation) |
| `/monitors/new`, `/monitors/:id/edit` | Controlled form with inline validation; in mock mode changes live in memory and are lost on reload |
| `/incidents` | Incident list with status filter, sorting and pagination in the URL |
| `*` | Not found page |

## Security

- No outbound calls to `targetUrl`: the URLs are display-only metadata.
- No secrets in the client code (`VITE_*` variables are public by definition).
- `.env*` is excluded from Git, except for `.env.example`.

## Known limitations and scope

- Checks are **always simulated** (`SIMULATED`): "Run simulated check" generates a random result and does not contact the `targetUrl`.
- No scheduler, polling, authentication or WebSocket: monitors go back to `UNKNOWN` if they have no recent checks (use Refresh and "Run simulated check").
- No cache or automatic retries on the frontend (D-036): each page re-reads the data when it opens.
- In mock mode the data lives in memory and is lost on reload.

## Evidence for the annual goal

- The **Coursera React** course has been completed and the certificate obtained. The proof is **external** to the repository
  (certificate on the user's Coursera profile) and is not included in the source code.
- Practical demonstration: this project, with the demo in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) and the examples explained in
  [docs/REACT_LEARNING_NOTES.md](docs/REACT_LEARNING_NOTES.md).

## Documentation

[Plan](docs/IMPLEMENTATION_PLAN.md) · [API contract](docs/API_CONTRACT.md) ·
[Decisions](docs/DECISIONS.md) · [Learning log](docs/LEARNING_LOG.md) · [Demo](docs/DEMO_SCRIPT.md) ·
[React notes](docs/REACT_LEARNING_NOTES.md) · [Architecture](docs/ARCHITECTURE.md) · [Runbook](docs/RUNBOOK.md) · [Evidence](docs/ANNUAL_GOAL_EVIDENCE.md)
