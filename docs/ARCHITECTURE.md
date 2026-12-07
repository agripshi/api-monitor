# Architecture

## Overview

```
Browser (React 19 + Vite)                    Spring Boot 3.5 (port 8080)          PostgreSQL 17
┌──────────────────────────────┐   /api/v1   ┌────────────────────────────┐       ┌────────────┐
│ pages → hooks → services     │ ──────────▶ │ controller → service → repo │ ───▶ │ public.*   │
│   (useFetch/useAction)       │   (proxy    │ StatusRules, seed SIMULATED │       │ (Flyway)   │
│ adapter: mock | api          │    Vite)    └────────────────────────────┘       └────────────┘
└──────────────────────────────┘
```

## Frontend (`frontend/src`)

- `app/` — `App.jsx` (provider + router), routes.
- `components/` — reusable components (layout, UI, chart, status badge).
- `features/{dashboard,monitors,incidents}` — pages, hooks and components per feature.
- `hooks/` — `useFetch` (read, AbortController), `useAction` (write), `RefreshProvider` (global reload). See D-036.
- `services/` — `index.js` picks the adapter from `VITE_DATA_SOURCE`: `mock/` (in-memory data, async) or `api/` (fetch to `/api/v1`).
- `styles/` — CSS tokens and per-component CSS Modules.

Data flow: page → hook (`useFetch`) → `services` → adapter → data. Errors arrive as `ApiError` (ProblemDetail with `fieldErrors`).

## Backend (`backend/`)

REST controller → service → JPA repository on PostgreSQL; migrations with Flyway; `StatusRules` derives the status
(UNKNOWN if the latest check is older than 3× the interval). CORS restricted to `http://localhost:5173`.
Contract: [API_CONTRACT.md](API_CONTRACT.md).

## Security and data constraints

- Checks are **always SIMULATED** and declared as such in the UI.
- `targetUrl` is metadata only: **no outbound HTTP request** is made to it.
- No secrets in `VITE_*` variables; no auth, scheduler or WebSocket in this version.
- Tables are always qualified with `public.`.

## Tests

Vitest + Testing Library + MSW (frontend, 178 tests), Testcontainers (backend), Playwright + axe (E2E in mock mode).
