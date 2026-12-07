# API Monitor — Implementation Plan

> **Fonte di verità:** `API_MONITOR_MASTER_SPEC.md` (v1.0) + `AGENTS.md`.
> **Stato piano:** 🟡 in revisione (in attesa di approvazione) · **Creato:** 2026-10-30
> **Legenda stato:** `[ ]` da fare · `[~]` in corso · `[x]` completato e verificato · `[!]` bloccato · `⏸` deferred (P2)
> Lingua: documentazione di progetto in italiano; codice, UI copy e API in inglese (spec §3).

---

## 1. Ricognizione iniziale (eseguita il 2026-10-30)

| Elemento | Esito reale | Impatto |
|---|---|---|
| Repository | Contiene solo spec, `AGENTS.md`, `START_HERE.md`, `docs/COPILOT_FIRST_PROMPT.md`, 3 agenti, 3 skill. **Nessun codice, nessun `.git`.** | Greenfield: M0 inizializza Git e scaffolding. |
| Node.js | `v25.1.0` (release "Current", **non LTS**) | Compatibile con Vite 8 (richiede ≥20.19/≥22.12). Raccomandato passare a Node 24 LTS; si documenta `engines` + `.nvmrc`. |
| npm | `11.6.4` | OK |
| Git | `2.45.1` | OK |
| Java | default `1.8.0_341`; **JDK 17.0.20 installato** in `C:\Program Files\Java\jdk-17.0.20.1` | M4 richiede `JAVA_HOME` → JDK 17. Non bloccante per M0–M3. |
| Maven | `3.9.16` | OK (M4 userà comunque Maven Wrapper). |
| Docker | Non installato, sostituito da **Podman 5.8.3** (macchina WSL attiva) | ✅ PostgreSQL 17 avviato e verificato con Podman; `podman compose` disponibile (D-012) |
| Versioni npm correnti (registry) | vite 8.3.5 · react 19.3.1 · react-router 8.5.1 · @tanstack/react-query 5.105.0 · recharts 3.10.1 · vitest 5.0.5 · msw 3.0.3 · @testing-library/react 16.3.3 · eslint 10.14.0 | Versioni effettive fissate dal `package-lock.json`, non hard-coded nei doc. |

## 2. Assunzioni (default della spec, salvo diversa indicazione)

- A1. Monorepo `frontend/`, `backend/`, `docs/`, `.github/` nella root attuale.
- A2. Frontend **JavaScript + JSX** (no TypeScript), CSS nativo + CSS Modules + design token CSS.
- A3. Porte: 5173 (React), 8080 (API), 5432 (DB), configurabili.
- A4. `VITE_DATA_SOURCE=mock` è il default finché M5 non è completo.
- A5. Git inizializzato localmente; **nessun push / remote** senza approvazione esplicita.
- A6. Dataset mock deterministico (PRNG con seed fisso), timestamp relativi a un "now" iniettabile per i test.
- A7. Nessuna richiesta di rete verso `targetUrl` in nessuna milestone ≤ M6 (spec §9).

## 3. Domande aperte

- ~~Q1. Installare Docker Desktop prima di M4 o usare un PostgreSQL locale nativo?~~ → **Risolta:** si usa Podman (D-012).
- Q2. Passare a Node 24 LTS? (default: consigliato, non bloccante)
- Q3. Repository GitHub remoto per CI (M6)? (default: CI scritta e validata localmente, nessun push)

## 4. Critical path verso la demo full-stack

```
M0 ─► M1 ─► M2 ─► M3 ─┐
                      ├─► M5 ─► M6
M0(API_CONTRACT) ─► M4┘      (M7 opzionale, richiede approvazione)
```

M4 dipende solo dal contratto API (M0) e può procedere in parallelo a M2–M3, ma per scelta didattica (frontend-first) parte **dopo** il checkpoint M3. Il runtime dei container è Podman (D-012).

---

## M0 — Discovery, setup e contratti

**Obiettivo:** progetto avviabile, toolchain verificata, contratti e documentazione di base.
**Agenti/skill:** `api-contract` (per `API_CONTRACT.md`), `quality-gates` (checkpoint).

| ID | Task | Dipende da | Priorità | Stato |
|---|---|---|---|---|
| M0-T1 | Ricognizione repository e toolchain; registrare esiti (§1) | — | P0 | [x] |
| M0-T2 | `git init` locale, `.gitignore` (node, java, IDE, `.env*` tranne `.env.example`), `.gitattributes` | M0-T1 | P0 | [x] |
| M0-T3 | Scaffolding `frontend/` con `create-vite` template **`react`** (JS); verifica assenza TypeScript | M0-T1 | P0 | [x] |
| M0-T4 | ESLint (flat config Vite + react-hooks + react-refresh) e Prettier project-level; script `lint`, `format` | M0-T3 | P0 | [x] |
| M0-T5 | Vitest + RTL + user-event + jsdom; `src/test/setup.js`; script `test`, `test:coverage`; smoke test | M0-T3 | P0 | [x] |
| M0-T6 | Config: `.env.example` (`VITE_DATA_SOURCE=mock`, `VITE_API_BASE_URL=/api/v1`), `src/lib/config.js` con validazione; Vite proxy `/api` → `:8080` predisposto | M0-T3 | P0 | [x] |
| M0-T7 | `engines` + `.nvmrc` (Node LTS consigliata) | M0-T3 | P1 | [x] |
| M0-T8 | `docs/API_CONTRACT.md` derivato da spec §5–§6 (endpoint, DTO, enum, errori, paginazione, null semantics) | M0-T1 | P0 | [x] |
| M0-T9 | `docs/DECISIONS.md` (ADR leggeri: JS vs TS, CSS Modules, TanStack Query, Recharts, Node version, mock adapter) | M0-T1 | P0 | [x] |
| M0-T10 | `README.md` root (scopo, prerequisiti, avvio, modalità mock/api, struttura, link docs) + `docs/LEARNING_LOG.md` iniziale | M0-T3 | P0 | [x] |
| M0-T11 | Checkpoint: `npm run lint`, `npm test -- --run`, `npm run build`, `npm run dev` (verifica HTTP 200 su :5173) | M0-T2…T10 | P0 | [x] |

**Criteri di accettazione M0**
- [x] `frontend/` è un'app Vite React **JavaScript** (nessun file `.ts/.tsx`, nessun `tsconfig`).
- [x] `npm run lint`, `npm test -- --run`, `npm run build` terminano con exit code 0 (output registrato).
- [x] Il dev server risponde su `http://localhost:5173`.
- [x] Esistono `README.md`, `.gitignore`, `frontend/.env.example`, `docs/API_CONTRACT.md`, `docs/DECISIONS.md`, `docs/LEARNING_LOG.md`, questo piano.
- [x] Nessun segreto o file `.env` reale committato.

---

## M1 — Fondamenti React e design system (frontend first)

**Obiettivo:** shell applicativa presentabile, routing funzionante, primitive UI riutilizzabili, dashboard statica con dati demo etichettati.
**Agenti/skill:** `react-feature` skill per ogni componente/pagina; `react-frontend` agent; `quality-reviewer` agent al checkpoint.

| ID | Task | Dipende da | Priorità | Stato |
|---|---|---|---|---|
| M1-T1 | Design token `styles/tokens.css` (colori spec §3, spacing, tipografia, radius, shadow, breakpoint) + `global.css` (reset, focus visibile, `prefers-reduced-motion`) | M0 | P0 | [x] |
| M1-T2 | Dominio stati: `lib/status.js` (unica mappa `UP/DEGRADED/DOWN/UNKNOWN` → label, tono, icona) + `lib/formatters.js` (percentuali, ms, date locale, `N/A` per null) con unit test | M0 | P0 | [x] |
| M1-T3 | Primitive UI `components/ui/`: `Button`, `Card`, `StatusBadge`, `Badge`, `Input`, `Select`, `Spinner`, `Skeleton`, `LoadingState`, `ErrorState` (con retry), `EmptyState` — CSS Modules, props documentate, accessibilità | M1-T1, M1-T2 | P0 | [x] |
| M1-T4 | Layout `components/layout/`: `AppShell`, `Sidebar` (NavLink, collassabile tablet/mobile), `Header` (nome app, badge **"Demo data — simulated checks"**), `PageHeader` | M1-T3 | P0 | [x] |
| M1-T5 | Routing dichiarativo `react-router`: `/`→`/dashboard`, `/dashboard`, `/monitors`, `/monitors/new`, `/monitors/:monitorId`, `/monitors/:monitorId/edit`, `/incidents`, `*` NotFound; pagine placeholder significative per route non ancora implementate; titolo documento per pagina | M1-T4 | P0 | [x] |
| M1-T6 | Dataset demo deterministico `services/mock/` (≥6 monitor, check orari 7 giorni, 1 DEGRADED, 1 DOWN, 1 UNKNOWN, 1 incidente aperto + ≥1 risolto) conforme a `API_CONTRACT.md`; funzioni pure di aggregazione (KPI, availability, p95 nearest-rank, trend) con unit test | M0-T8, M1-T2 | P0 | [x] |
| M1-T7 | Dashboard statica: `KpiCard` + griglia KPI, riepilogo stati, tabella stato servizi, incidenti recenti, selettore range 24h/7d (stato locale), grafico trend Recharts lazy (anticipato da M2, vedi D-005) | M1-T3, M1-T5, M1-T6 | P0 | [x] |
| M1-T8 | Test: `StatusBadge` (tutti gli stati, testo non solo colore), `KpiCard` (`N/A` per null), routing (redirect, NotFound, nav), primitive principali, aggregazioni mock | M1-T3…T7 | P0 | [x] |
| M1-T9 | Learning log: JSX, componenti, props/children, composizione, `map` + key, rendering condizionale, `useState`, parallelo con Angular; aggiornamento `DECISIONS.md` | M1-T7 | P0 | [x] |
| M1-T10 | Checkpoint: lint/test/build, verifica manuale/visiva responsive (375px, desktop), review `quality-reviewer` | M1-T1…T9 | P0 | [x] |

**Criteri di accettazione M1**
- [x] Navigazione funzionante su tutte le route della spec §3, incluso redirect `/` e pagina 404.
- [x] Un **solo** `StatusBadge` + una sola mappa stati usati ovunque; stato comunicato con testo/icona oltre al colore.
- [x] Dashboard mostra KPI, breakdown stati, tabella servizi e incidenti recenti da dataset deterministico, con `N/A` per metriche nulle.
- [x] Badge "Demo data — simulated checks" sempre visibile; nessuna richiesta di rete esterna.
- [x] Layout usabile a ~375px e desktop; focus da tastiera visibile; sidebar accessibile.
- [x] lint + test + build verdi; `LEARNING_LOG.md` aggiornato.

---

## M2 — Dashboard e lista con service mock adapter

**Agenti/skill:** `react-feature`, `api-contract`.

| ID | Task | Dipende da | Stato |
|---|---|---|---|
| M2-T1 | `services/apiClient.js` (fetch, errori normalizzati ProblemDetail) + `dashboardApi`, `monitorsApi`, `incidentsApi` con selezione adapter via `VITE_DATA_SOURCE` | M1 | [x] |
| M2-T2 | Mock adapter asincrono (latenza simulata, errori simulabili) con stesso contratto dell'API | M2-T1 | [x] |
| M2-T3 | TanStack Query: `QueryClientProvider`, `lib/queryKeys.js`, `useDashboardSummary(range)` | M2-T1 | [x] |
| M2-T4 | Dashboard dinamica via `useDashboardSummary` (il `ResponseTimeChart` esiste già da M1), range in URL (`useSearchParams`), stati loading/error | M2-T3 | [x] |
| M2-T5 | `MonitorsPage`: search/status filter/paginazione in URL search params, `DataTable`, loading/error/empty | M2-T3 | [x] |
| M2-T6 | `IncidentsPage`: lista, stato/severità, ordinamento, empty state | M2-T3 | [x] |
| M2-T7 | Test con MSW/fixtures (range → richiesta corretta, filtri, paginazione, errore + retry); test compatibilità shape mock/api | M2-T4…T6 | [x] |
| M2-T8 | Learning log (`useEffect` vs derivazioni, custom Hook, server state vs UI state) | M2-T7 | [x] |

**Criteri di accettazione M2:** frontend completamente funzionante senza backend; cambio range e filtri si riflettono nell'URL e nei dati; stati loading/error/empty coperti da test; lint/test/build verdi.

## M3 — CRUD e dettaglio monitor (mock mode)

| ID | Task | Dipende da | Stato |
|---|---|---|---|
| M3-T1 | `lib/validation.js` (regole spec §5.1) + `MonitorForm` controllato, errori inline, `aria-live` | M2 | [x] |
| M3-T2 | `MonitorFormPage` create/edit con `useMonitorMutations` (invalidazioni), disabilitazione submit, retention dati su errore, field errors server | M3-T1 | [x] |
| M3-T3 | `Modal`/`ConfirmDialog` accessibile + archive; `Toast` (Context giustificato) | M2 | [x] |
| M3-T4 | `MonitorDetailPage`: stato, target URL etichettato "Simulated monitor; no outbound network requests", soglie, ultimi check, grafico, incidenti correlati, 404 | M2 | [x] |
| M3-T5 | (P1) "Run check" simulato con etichetta esplicita | M3-T4 | [~] rinviato (D-026) |
| M3-T6 | Unsaved-changes guard (dove fattibile) | M3-T2 | [x] |
| M3-T7 | Test create/edit/archive/validazione/errore; Playwright smoke mock-mode se i browser sono installabili | M3-T1…T5 | [x] senza Playwright (D-026) |
| M3-T8 | Learning log (form controllati, callback props, immutabilità, mutation) | M3-T7 | [x] |

**Criteri di accettazione M3:** journey J2, J3, J5 completi in mock mode; test verdi; nessuna chiamata a `targetUrl`.

## M4 — Spring Boot + PostgreSQL

**Prerequisiti:** Podman con la macchina avviata (`podman machine start`), `JAVA_HOME` → JDK 17. **Agente/skill:** `spring-api`, `api-contract`.

| ID | Task | Dipende da | Stato |
|---|---|---|---|
| M4-T1 | Scaffold Spring Boot 3.5.x (versione patch verificata), Maven Wrapper, profili `dev`/`test`, Actuator, `compose.yaml` PostgreSQL 17 (`postgres:17-alpine`, avvio con `podman compose up -d`) | M0-T8 | [x] |
| M4-T2 | Flyway V1: `monitors`, `check_results`, `incidents`, vincoli, indici (`monitor_id, checked_at DESC`) | M4-T1 | [x] |
| M4-T3 | Entità, repository, DTO, mapper; `GlobalExceptionHandler` ProblemDetail + `fieldErrors` | M4-T2 | [x] |
| M4-T4 | `MonitorService` CRUD/archive/paginazione/filtri; `StatusService` (stale = 3×interval) con `Clock` | M4-T3 | [x] |
| M4-T5 | `DashboardService` (KPI, availability, error rate, avg, p95 nearest-rank, trend orario/giornaliero UTC) | M4-T4 | [x] |
| M4-T6 | Incidenti: transizioni non-DOWN→DOWN, no duplicati, risoluzione; endpoint lista | M4-T4 | [x] |
| M4-T7 | Seeder idempotente deterministico; (P1) `POST /checks/simulate` | M4-T6 | [x] |
| M4-T8 | Test: unit servizi, MockMvc (validazione, 404, paging, errori), Testcontainers su Podman (fallback `DOCKER_HOST`, vedi D-012) | M4-T3…T7 | [x] |

**Criteri di accettazione M4:** `./mvnw verify` verde; endpoint §6 funzionanti via curl su DB locale; nessuna chiamata HTTP in uscita. ✅ Verificati (vedi Note M4).

## M5 — Integrazione frontend/backend

| ID | Task | Dipende da | Stato |
|---|---|---|---|
| M5-T1 | Adapter API reale, proxy Vite, CORS dev ristretto a `localhost:5173` | M3, M4 | [x] |
| M5-T2 | `VITE_DATA_SOURCE=api` senza modifiche a pagine/componenti; verifica di tutti i flussi | M5-T1 | [~] verificato via test live e DevTools (dashboard); flussi di scrittura da provare a mano |
| M5-T3 | Allineamento contratti (docs, fixture, DTO, test) | M5-T2 | [x] test live `liveApi.test.js` |
| M5-T4 | Pulsante "Run simulated check" (Fase C del piano di semplificazione) | M5-T2 | [x] |

**Criteri di accettazione M5:** demo full-stack con richieste REST visibili in DevTools; entrambe le modalità funzionanti.

## M6 — Qualità, evidenze, handover

| ID | Task | Dipende da | Stato |
|---|---|---|---|
| M6-T1 | Audit a11y/responsive; E2E Playwright | M5 | [x] |
| M6-T2 | `.github/workflows/ci.yml` (frontend lint/test/build, backend `./mvnw verify`) | M5 | [x] |
| M6-T3 | `ARCHITECTURE.md`, `RUNBOOK.md`, `DEMO_SCRIPT.md`, `ANNUAL_GOAL_EVIDENCE.md` (Coursera: esterno/pending) | M5 | [x] |
| M6-T4 | Review finale `quality-reviewer` + `quality-gates` | M6-T1…T3 | [x] |

**Criteri di accettazione M6:** Definition of Done spec §10 interamente spuntata.

## M7 — ⏸ Opzionale (richiede approvazione esplicita)

Probe HTTP reale allowlisted con tutti i controlli SSRF di spec §9, scheduler, export CSV, auth. **Non pianificato in dettaglio.**

---

## 5. Comandi di verifica (frontend)

```powershell
cd frontend
npm ci
npm run lint
npm test -- --run
npm run test:coverage
npm run build
npm run dev   # http://localhost:5173
```

## 6. Registro avanzamento

| Data | Milestone | Esito | Note |
|---|---|---|---|
| 2026-10-30 | Piano | Creato | In attesa di approvazione |
| 2026-10-30 | Piano | Approvato | Approvato dall'utente, con `git init` locale (nessun remote) |
| 2026-10-30 | M0 | ✅ Completata | Vite 8 + React 19 (JS). Esiti: `npm run lint` exit 0; `npm run format:check` ok; `npm run build` exit 0 (chunk principale 289 kB, chunk grafico 366 kB lazy); `npm run dev` → HTTP 200 su `/`, `/dashboard`, `/incidents`. Nessun file `.ts/.tsx`/`tsconfig` |
| 2026-10-30 | M1 | ✅ Completata | `npx vitest run`: **73/73** test, 10 file. `npm run test:coverage`: statement 97%, branch 87%. Verifica visiva con Edge headless a 1366px e 375px (iframe), grafico Recharts renderizzato. `grep` conferma nessun `fetch`/`axios`/`XMLHttpRequest` in `src/` |
| 2026-10-30 | M1-T10 review | ✅ SHIP | `quality-reviewer` (code-review): 0 blocker/high, 1 medium, 3 low, tutti risolti: (1) etichette 7d in UTC + tooltip con data (D-014); (2) test per `recentIncidents`, tie-break e metriche null; (3) gestione del focus nel drawer mobile, con test; (4) M1-T10 segnato come completato solo dopo la review |
| 2026-10-30 | M2 | ✅ Completata | `npx vitest run`: **130/130** test, 16 file (MSW per `apiClient` e per il contract test mock/api). `npm run test:coverage`: statement 95,4%, branch 90,3%. `npm run lint` exit 0, `prettier --check` ok, `npm run build` ok (chunk principale 341 kB / 107 kB gzip, chunk grafico 366 kB lazy). Verifica visiva con Edge headless di `/dashboard?range=7d`, `/monitors?size=5&page=2`, `/incidents?status=OPEN` |
| 2026-10-30 | M2 review | ✅ risolta | `quality-reviewer` (code-review): 1 medium, 2 low, tutti risolti con test: (1) la tabella "Service status" della dashboard ora segue lo stesso polling di 60 s dei KPI; (2) `StaleDataAlert` condiviso mostra l'avviso "could not be refreshed" in **tutti** i rami con dati vecchi (empty state, tabella servizi, dettaglio monitor); (3) `?page=` oltre il limite di un `int` Java torna a pagina 1 invece di generare un 400 senza via d'uscita |
| 2026-10-30 | M3 | ✅ Completata | `npx vitest run`: **167/167** test, 20 file. `npm run test:coverage`: statement 95,6%, branch 90,2%. `npm run lint` exit 0, `npm run build` ok (chunk grafico dettaglio 5 kB, `LineChart` condiviso 352 kB lazy). Verifica visiva con Edge headless di `/monitors/new` e `/monitors/:id` (grafico, check, incidenti). Archivio/modifica/creazione coperti da test di pagina |
| 2026-10-30 | M3 review | ✅ risolta | `code-review`: 1 medium, risolto con test: dopo una modifica del nome anche le query degli incidenti (che contengono `monitorName`) vengono invalidate, non solo liste e dashboard |
| 2026-12-06 | M4 | ✅ Completata | `mvnw verify`: **19/19** test (inclusi 6 di integrazione su PostgreSQL 17 via Testcontainers/Podman). Smoke `curl` ok su DB compose. Modifiche non committate (a cura dell'utente) |

**Note M1**
- `MonitorsPage` e `IncidentsPage` sono **anteprime in sola lettura**. Filtri, paginazione e stati loading/error arrivano in M2 con il service layer.
- In M1 non c'è un pulsante "refresh" nell'header, perché non esiste ancora un fetching. Arriverà con TanStack Query (M2).
- (superata in M3) `/monitors/new` ed edit erano placeholder; un id sconosciuto mostra "Monitor not found".
- Limiti noti: su mobile le tabelle scorrono orizzontalmente (un layout a card è previsto in M6 se necessario); Edge headless non scende sotto ~500px di finestra, quindi la verifica a 375px è stata fatta tramite iframe.

**Note M2**
- Dipendenze aggiunte: `@tanstack/react-query` 5 (runtime), `msw` 2 (dev, solo test).
- Contratto aggiornato: parametro `sort` per `/incidents`, chiarimenti C8–C10 (`API_CONTRACT.md` §7). Decisioni D-015…D-020.
- Per vedere gli stati di caricamento/errore in dev: `VITE_MOCK_LATENCY_MS=1500` e/o `VITE_MOCK_FAILURE_RATE=0.5` in `frontend/.env.local`.
- Lavoro in più rispetto al piano: `ErrorBoundary` sulle pagine (D-020), emerso dalla verifica visiva.
- Nota per lo sviluppo: avviare **un solo** `npm run dev` alla volta. Un secondo server ri-ottimizza `node_modules/.vite` e il primo
  risponde `504 Outdated Optimize Dep` ai chunk lazy (in quel caso basta riavviarlo).

**Note M3**
- Nuovi componenti riusabili: `Textarea`, `Checkbox`, `Modal`, `ConfirmDialog`, `ToastProvider`/`useToast`; dominio: `MonitorForm`,
  `MonitorActivity` (checks + incidenti), `CheckResponseLineChart` (lazy). Decisioni D-021…D-026, contratto C11–C13.
- Limiti noti: l'unsaved-changes guard non blocca i link interni (D-024); "Run check" rinviato (D-026); i dati demo si resettano al reload.

**Note M4**
- Backend in `backend/` (Spring Boot 3.5.16, Java 17, Maven Wrapper), DB PostgreSQL 17 con `compose.yaml` via Podman. Decisioni D-027…D-033.
- Risultati: `mvnw verify` → **19 test verdi** (unit: validatore, metriche, regole di stato/incidenti; integrazione con Testcontainers su Podman:
  health, dashboard coerente, CRUD, PATCH, simulate, errori ProblemDetail, filtri e paginazione). Smoke test con `curl` sul DB di compose:
  `/api/v1/health` → `{"status":"UP"}`, lista monitor (7 totali, 6 attivi nella dashboard) e 400 con `fieldErrors`. Nessuna richiesta in uscita.
- Dati demo backend = stessi scenari del mock (dashboard: 6 monitor attivi, 3 UP / 1 DEGRADED / 1 DOWN / 1 UNKNOWN).
- Build autonoma: Maven Central tramite `backend/.mvn/maven.config` (D-033), nessun Nexus.
- Non fatto: test `@WebMvcTest` separati (la validazione/404/paginazione sono coperti dai test di integrazione con MockMvc); nessun commit
  (li esegue l'utente).

| 2026-12-06 | M5 (Fasi A–C del piano di semplificazione) | 🔄 In corso | Branch `simplify-react-basics`. Frontend: lint ok, **173 test** ok (+2 live opt-in), build ok. Test live contro il backend reale: stessi campi di mock, create/update/archive, 400/404, `runCheck` (201) e 409 su monitor in pausa. Nuovo pulsante "Run simulated check" (mock e API). Manca la prova manuale dei flussi di scrittura in browser |

**Note M5**
- `frontend/.env.local` (ignorato da git) con `VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080`; serve riavviare `npm run dev`.
- I test unitari forzano `VITE_DATA_SOURCE=mock` in `vite.config.js` (`test.env`): senza, `.env.local` farebbe usare l'API reale ai test (D-034).
- Test live opt-in: `$env:VITE_API_BASE_URL='http://localhost:8080/api/v1'; npx vitest run src/services/api/liveApi.test.js` (backend acceso).
- Dopo il seed i monitor diventano `UNKNOWN` (ultimo check più vecchio di 3 × intervallo, nessuno scheduler): il pulsante "Run simulated check" li riporta a UP/DEGRADED/DOWN (D-035).
- **Fase D:** TanStack Query sostituito da `useFetch`/`useAction`/`RefreshContext` (D-036). Frontend: lint ok, **178 test** ok (+3 live opt-in), build ok (chunk principale 327 kB, era 363 kB). Il flusso "dopo una modifica si rileggono dashboard/liste/incidenti" ora avviene perché ogni pagina rilegge i dati al mount.

- **Fase E:** aggiunti `docs/DEMO_SCRIPT.md` (demo di ~5 min) e `docs/REACT_LEARNING_NOTES.md`; README con limiti noti ed evidenze (certificato Coursera ottenuto, prova esterna al repository); sezione nel LEARNING_LOG.

**Prossimo passo:** M6 completata (E2E 10/10, axe WCAG2 A/AA a 375/1366px, CI scritta, ARCHITECTURE/RUNBOOK/ANNUAL_GOAL_EVIDENCE, review con fix a `useFetch`, D-037). Restano a cura dell'utente: verifica manuale in API mode, commit/push e prima esecuzione della CI su GitHub.
