# Architettura

## Panoramica

```
Browser (React 19 + Vite)                    Spring Boot 3.5 (porta 8080)         PostgreSQL 17
┌──────────────────────────────┐   /api/v1   ┌────────────────────────────┐       ┌────────────┐
│ pages → hooks → services     │ ──────────▶ │ controller → service → repo │ ───▶ │ public.*   │
│   (useFetch/useAction)       │   (proxy    │ StatusRules, seed SIMULATED │       │ (Flyway)   │
│ adapter: mock | api          │    Vite)    └────────────────────────────┘       └────────────┘
└──────────────────────────────┘
```

## Frontend (`frontend/src`)

- `app/` — `App.jsx` (provider + router), rotte.
- `components/` — componenti riutilizzabili (layout, UI, grafico, badge di stato).
- `features/{dashboard,monitors,incidents}` — pagine, hook e componenti per funzionalità.
- `hooks/` — `useFetch` (lettura, AbortController), `useAction` (scrittura), `RefreshProvider` (ricarica globale). Vedi D-036.
- `services/` — `index.js` sceglie l'adapter da `VITE_DATA_SOURCE`: `mock/` (dati in memoria, async) oppure `api/` (fetch verso `/api/v1`).
- `styles/` — token CSS e CSS Modules per componente.

Flusso dati: pagina → hook (`useFetch`) → `services` → adapter → dati. Gli errori arrivano come `ApiError` (ProblemDetail con `fieldErrors`).

## Backend (`backend/`)

Controller REST → service → repository JPA su PostgreSQL; migrazioni con Flyway; `StatusRules` deriva lo stato
(UNKNOWN se l'ultimo check è più vecchio di 3× l'intervallo). CORS limitato a `http://localhost:5173`.
Contratto: [API_CONTRACT.md](API_CONTRACT.md).

## Vincoli di sicurezza e dati

- I check sono **sempre SIMULATED** e dichiarati come tali nella UI.
- `targetUrl` è solo metadato: **nessuna richiesta HTTP in uscita** verso di esso.
- Nessun segreto nelle variabili `VITE_*`; nessuna auth, scheduler o WebSocket in questa versione.
- Tabelle sempre qualificate con `public.`.

## Test

Vitest + Testing Library + MSW (frontend, 178 test), Testcontainers (backend), Playwright + axe (E2E in modalità mock).
