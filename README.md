# API Monitor

Dashboard web per monitorare lo stato di salute di API (UP / DEGRADED / DOWN / UNKNOWN), con KPI, trend dei tempi
di risposta e incidenti. È un progetto di apprendimento **React.js** full-stack (React + Spring Boot + PostgreSQL).

> ⚠️ **Dati simulati.** In **modalità mock** i check sono **generati localmente** da un dataset demo deterministico; in
> **modalità API** li genera il backend (valori pseudo-casuali tramite "Run simulated check", seed demo) e li salva in PostgreSQL,
> sempre marcati `SIMULATED`. In entrambi i casi l'applicazione **non effettua nessuna richiesta di rete** verso gli URL dei monitor, e l'interfaccia lo dichiara
> sempre con il badge "Demo data — simulated checks".

## Stato

| Milestone | Contenuto | Stato |
|---|---|---|
| M0 | Setup, tooling, contratto API, piano | ✅ |
| M1 | Shell, routing, design system, dashboard statica | ✅ |
| M2 | Service layer + adapter mock asincrono, filtri nell'URL (TanStack Query rimosso nella Fase D, D-036) | ✅ |
| M3 | CRUD monitor (form, validazione, archiviazione), dettaglio con check, grafico e incidenti, in modalità mock | ✅ |
| M4 | Backend Spring Boot + PostgreSQL (Podman), API REST, seed demo SIMULATED, test con Testcontainers | ✅ |
| M5 | Integrazione frontend/backend (adapter, proxy, "Run simulated check") e semplificazione React (D-034…D-036) | ✅ (verifica manuale in API mode a cura dell'utente) |
| M6 | E2E Playwright + a11y, CI, architettura, runbook, evidenze | ✅ |

Dettagli in [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md).

## Prerequisiti

- **Node.js** ≥ 20.19 (raccomandato **24 LTS**, vedi `frontend/.nvmrc`) e npm ≥ 10
- Per M4 e oltre: JDK 17, Maven 3.9+, un runtime di container per PostgreSQL: **Podman** (usato in questo progetto) o Docker

## Avvio del backend (M4)

```powershell
podman compose up -d db                         # PostgreSQL 17 su 127.0.0.1:5432 (con Docker: docker compose up -d db)
cd backend
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-17.0.20.1'   # serve il JDK 17
.\mvnw.cmd spring-boot:run                      # http://localhost:8080/api/v1/health
.\mvnw.cmd verify                               # unit + integrazione (Testcontainers, usa Podman/Docker)
```

Al primo avvio il seeder carica 7 monitor **SIMULATED** (`SEED_ENABLED=false` per disattivarlo). Nessuna richiesta parte mai verso
i `targetUrl`. Maven usa **solo Maven Central**: `backend/.mvn/maven.config` ignora qualsiasi `settings.xml` locale
o di rete aziendale (D-033), quindi non servono VPN né flag. Con Podman può servire
`$env:TESTCONTAINERS_RYUK_DISABLED='true'` per i test.

## Avvio rapido (frontend, modalità mock)

```powershell
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Configurazione opzionale: copiare `frontend/.env.example` in `frontend/.env.local`.

**Modalità full-stack (API reale):** con DB e backend avviati (sezione sopra), creare `frontend/.env.local` con
`VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080` e riavviare `npm run dev`.
In DevTools → Network le chiamate vanno a `/api/v1/...`. I monitor diventano `UNKNOWN` se non hanno check recenti: usare
**Run simulated check** nel dettaglio del monitor. Per tornare al mock, rimuovere `VITE_DATA_SOURCE` da `.env.local`.

| Variabile | Default | Descrizione |
|---|---|---|
| `VITE_DATA_SOURCE` | `mock` | Sorgente dati: `mock` (dati simulati, nessun backend) o `api` (REST API, backend da M4/M5) |
| `VITE_MOCK_LATENCY_MS` | `400` | Solo mock: latenza simulata in ms (0–10000; `0` nei test) |
| `VITE_MOCK_FAILURE_RATE` | `0` | Solo mock: quota di chiamate che falliscono con un 503 simulato (0–1), utile per vedere gli stati di errore |
| `VITE_API_BASE_URL` | `/api/v1` | Base URL dell'API (usata da M5) |
| `DEV_PORT` | `5173` | Porta del dev server (letta solo da Vite, non esposta al browser) |
| `API_PROXY_TARGET` | `http://localhost:8080` | Destinazione del proxy `/api` in sviluppo |

## Script (cartella `frontend/`)

| Comando | Cosa fa |
|---|---|
| `npm run dev` | Dev server con HMR |
| `npm run build` | Build di produzione in `dist/` |
| `npm run preview` | Serve la build di produzione |
| `npm run lint` | ESLint (regole React Hooks incluse) |
| `npm run format` / `format:check` | Prettier |
| `npm test` | Vitest in watch mode (`npm test -- --run` per una singola esecuzione) |
| `npm run test:coverage` | Test con report di coverage |

## Struttura

```text
api-monitor/
├─ API_MONITOR_MASTER_SPEC.md   # specifica (fonte di verità)
├─ AGENTS.md                    # regole per gli agenti AI
├─ .github/agents, .github/skills
├─ docs/
│  ├─ IMPLEMENTATION_PLAN.md    # milestone, task, stato
│  ├─ API_CONTRACT.md           # contratto REST v1 + regole di dominio
│  ├─ DECISIONS.md              # decisioni tecniche
│  └─ LEARNING_LOG.md           # concetti React applicati
└─ frontend/
   └─ src/
      ├─ app/                   # App, tabella delle route, pagine di sistema (404)
      ├─ components/
      │  ├─ ui/                 # design system: Button, Card, StatusBadge, DataTable, stati…
      │  └─ layout/             # AppShell, Sidebar, Header, PageHeader
      ├─ features/              # dashboard, monitors, incidents (pagine + componenti + hook)
      ├─ hooks/                 # useFetch (lettura), useAction (scrittura), RefreshProvider, useDocumentTitle
      ├─ lib/                   # config, parametri URL, formattatori, range temporali, validazione
      ├─ services/              # adapter dati: mock/ (dataset demo + regole di dominio) e api/ (fetch + ProblemDetail)
      ├─ styles/                # design token + stili globali
      └─ test/                  # setup e helper di test
```

## Pagine

| Route | Contenuto |
|---|---|
| `/dashboard` | KPI, trend dei tempi di risposta (`?range=24h\|7d`), ripartizione per stato, tabella servizi, incidenti recenti; si aggiorna col pulsante Refresh |
| `/monitors` | Elenco dei monitor con ricerca, filtro per stato e paginazione nell'URL (`?search=&status=&page=&size=`) |
| `/monitors/:id` | Configurazione, ultimi check, grafico dei tempi di risposta, incidenti correlati, modifica e archiviazione (con conferma) |
| `/monitors/new`, `/monitors/:id/edit` | Form controllato con validazione inline; in modalità mock le modifiche vivono in memoria e si perdono al ricaricamento |
| `/incidents` | Elenco degli incidenti con filtro per stato, ordinamento e paginazione nell'URL |
| `*` | Pagina non trovata |

## Sicurezza

- Nessuna chiamata in uscita verso `targetUrl`: gli URL sono solo metadati di visualizzazione.
- Nessun segreto nel codice client (le variabili `VITE_*` sono pubbliche per definizione).
- `.env*` è escluso da Git, con l'eccezione di `.env.example`.

## Limiti noti e ambito

- I check sono **sempre simulati** (`SIMULATED`): "Run simulated check" genera un risultato casuale, non contatta il `targetUrl`.
- Nessuno scheduler, polling, autenticazione o WebSocket: i monitor tornano `UNKNOWN` se non hanno check recenti (usare Refresh e "Run simulated check").
- Nessuna cache né retry automatici sul frontend (D-036): ogni pagina rilegge i dati quando si apre.
- In modalità mock i dati vivono in memoria e si perdono al reload.

## Evidenze per l'obiettivo annuale

- Il percorso **Coursera su React** è stato completato e il certificato è stato ottenuto. La prova è **esterna** al repository
  (certificato sul profilo Coursera dell'utente) e non è inclusa nel codice sorgente.
- Dimostrazione pratica: questo progetto, con la demo in [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) e gli esempi spiegati in
  [docs/REACT_LEARNING_NOTES.md](docs/REACT_LEARNING_NOTES.md).

## Documentazione

[Piano](docs/IMPLEMENTATION_PLAN.md) · [Contratto API](docs/API_CONTRACT.md) ·
[Decisioni](docs/DECISIONS.md) · [Learning log](docs/LEARNING_LOG.md) · [Demo](docs/DEMO_SCRIPT.md) ·
[Note React](docs/REACT_LEARNING_NOTES.md) · [Architettura](docs/ARCHITECTURE.md) · [Runbook](docs/RUNBOOK.md) · [Evidenze](docs/ANNUAL_GOAL_EVIDENCE.md)
