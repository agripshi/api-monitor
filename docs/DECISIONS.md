# Decision Log (ADR leggeri)

Formato: contesto → decisione → conseguenze. Stato: ✅ accettata · 🔄 da rivedere · ⏳ aperta.

| ID | Titolo | Stato | Milestone |
|---|---|---|---|
| D-001 | JavaScript + JSX, niente TypeScript | ✅ | M0 |
| D-002 | Vite 8 + template React JS, ESLint al posto di oxlint | ✅ | M0 |
| D-003 | CSS Modules + design token in CSS custom properties | ✅ | M0/M1 |
| D-004 | React Router 7+ in modalità dichiarativa (`react-router`) | ✅ | M1 |
| D-005 | Recharts anticipato a M1, caricato in lazy | ✅ | M1 |
| D-006 | Dataset demo deterministico + regole di dominio pure | ✅ | M1 |
| D-007 | In M1 lo stato del range è `useState`; in M2 passa all'URL | 🔄 | M1 → M2 |
| D-008 | `VITE_DATA_SOURCE` accetta solo `mock` fino a M5 | 🔄 | M0 → M5 |
| D-009 | Icone SVG inline, nessuna icon library | ✅ | M1 |
| D-010 | Vitest + Testing Library + jsdom; globals disattivati | ✅ | M0 |
| D-011 | Node 25 in uso, Node 24 LTS raccomandato | ⏳ | M0 |
| D-012 | Podman al posto di Docker per PostgreSQL (Compose + Testcontainers) | ✅ | M4 |
| D-013 | Git locale, nessun remote né push | ✅ | M0 |
| D-014 | Etichette dei bucket 7d in giorni UTC; tooltip con data completa | ✅ | M1 |

---

### D-001 — JavaScript + JSX, niente TypeScript
- **Contesto:** la spec (§4) richiede JavaScript + JSX. L'obiettivo è imparare React, non il sistema di tipi.
- **Decisione:** file `.js`/`.jsx`. Le forme dei DTO sono documentate in `docs/API_CONTRACT.md` e nei JSDoc delle funzioni pubbliche.
- **Conseguenze:** meno sicurezza a compile time. La compensano test unitari sulle regole di dominio e ESLint.

### D-002 — Vite 8 + template React JS, ESLint al posto di oxlint
- **Contesto:** `create-vite@9` genera un template React che usa **oxlint**. La spec richiede ESLint + Prettier.
  Nota pratica: `npm create vite@latest frontend -- --template react` ha ignorato il flag e ha prodotto un template TypeScript vanilla.
- **Decisione:** scaffold con `npx create-vite@9.3.3 frontend --template react --no-interactive`. oxlint è stato rimosso
  e sostituito da ESLint 10 (flat config) con `@eslint/js`, `eslint-plugin-react-hooks` (preset `recommended`, che include le regole del React Compiler, ad esempio la purezza del render) e `eslint-plugin-react-refresh`, più `eslint-config-prettier`.
- **Conseguenze:** lint più lento di oxlint, ma lo strumento è quello richiesto e le regole dei Hooks sono complete.

### D-003 — CSS Modules + design token
- **Contesto:** servono stile isolato per componente e coerenza visiva senza aggiungere librerie.
- **Decisione:** `src/styles/tokens.css` definisce colori, spaziature, tipografia, raggi e layout come custom properties. Ogni componente ha il proprio `*.module.css`.
  Niente CSS-in-JS né Tailwind.
- **Conseguenze:** i nomi delle classi sono locali (simile a `ViewEncapsulation` in Angular). I temi sono possibili ridefinendo i token. Nei test le classi non vengono hashate (`classNameStrategy: 'non-scoped'`).

### D-004 — React Router in modalità dichiarativa
- **Contesto:** React Router 7+ offre tre modalità (declarative, data, framework).
- **Decisione:** modalità **dichiarativa** (`BrowserRouter`, `Routes`, `Route`, `Outlet`, `NavLink`), con import da `react-router`.
  Il data loading resta compito di TanStack Query (M2), non dei loader del router.
- **Conseguenze:** API più semplice da imparare. Una sola libreria gestisce lo stato server.

### D-005 — Recharts anticipato a M1, caricato in lazy
- **Contesto:** il piano prevedeva i grafici in M2, ma la dashboard M1 (dati statici realistici) è più efficace con il trend.
  Il primo build ha prodotto un chunk da ~650 kB con warning.
- **Decisione:** Recharts è entrato in M1. Il componente grafico è caricato con `React.lazy` + `Suspense`, e il fallback è uno skeleton.
- **Conseguenze:** chunk principale ~289 kB, chunk grafico ~366 kB caricato on demand, nessun warning. Il grafico ha sempre
  un riassunto testuale (`figcaption`) per l'accessibilità. Nei test i contenuti del grafico vanno cercati con `findBy*`.

### D-006 — Dataset demo deterministico + regole di dominio pure
- **Contesto:** la spec vieta dati "live" finti e richiede dati simulati sempre etichettati e test basati su un unico dataset coerente.
- **Decisione:** `services/mock/demoDataset.js` genera i check con un PRNG con seed (`mulberry32`, seed `20261030`)
  ancorato all'istante di caricamento. Gli scenari sono fissi: un incidente risolto, un servizio degradato, un incidente
  aperto, un monitor stale (`UNKNOWN`) e uno in pausa. Le regole (stato, KPI, P95, trend, incidenti) sono funzioni pure in `domain.js`, che il backend M4 deve replicare.
- **Conseguenze:** i numeri sono stabili e verificabili. Il dataset non fa richieste di rete. Il frontend mostra sempre "Demo data — simulated checks".

### D-007 — Stato del range con `useState` in M1
- **Contesto:** la spec chiede lo stato dei filtri nell'URL (M2).
- **Decisione:** in M1 il selettore 24h/7d usa `useState` locale, che è più semplice e didattico. In M2 passerà a `useSearchParams`.
- **Conseguenze:** in M1 il range non sopravvive al refresh né si può condividere tramite link. È un limite noto e accettato.

### D-008 — `VITE_DATA_SOURCE` limitato a `mock`
- **Decisione:** `lib/config.js` accetta solo `mock`. Un valore diverso produce un `console.warn` e il ritorno a `mock`. L'adapter `api` arriverà in M5.
- **Conseguenze:** non si può dichiarare "API mode" senza un backend reale.

### D-009 — Icone SVG inline
- **Decisione:** `components/ui/Icon.jsx` contiene un piccolo set di path SVG (stile Lucide, disegnati a mano), con `aria-hidden`.
- **Conseguenze:** nessuna dipendenza aggiuntiva. Il set va esteso a mano quando serve.

### D-010 — Stack di test
- **Decisione:** Vitest 4 (resolved da npm), jsdom, Testing Library, jest-dom (`@testing-library/jest-dom/vitest`), user-event.
  I globals sono disattivati: si importa da `vitest` e il cleanup è registrato in `src/test/setup.js`. Il setup include uno stub di `ResizeObserver` per Recharts.
- **Conseguenze:** i test sono espliciti e leggibili. Le query seguono le priorità di Testing Library (prima i ruoli accessibili).

### D-011 — Versione di Node ⏳
- **Contesto:** sulla macchina è installato Node 25.1.0, che non è LTS.
- **Decisione:** `.nvmrc` = `24` e `engines.node >= 20.19.0`, il requisito di Vite 8. Lint, test e build sono verificati su Node 25.
- **Azione:** installare Node 24 LTS prima di M6 e ri-verificare. La CI userà Node 24.

### D-012 — Podman al posto di Docker
- **Contesto:** la spec (§4) chiede PostgreSQL 16+ con Docker Compose e, se possibile, Testcontainers. Docker non è installato, ma c'è
  **Podman 5.8.3** con la macchina WSL `podman-machine-default` (rootful) attiva.
- **Verifica (2026-10-30):** `podman run postgres:17-alpine` → `pg_isready` ok, `PostgreSQL 17.10`, porta pubblicata raggiungibile
  da Windows. `podman compose` funziona tramite il provider `docker-compose` v5.1.1. La pipe compatibile Docker
  `\\.\pipe\docker_engine` esiste, quindi Testcontainers dovrebbe funzionare (da confermare in M4-T8).
- **Decisione:** usare Podman. Il `compose.yaml` resta standard (funziona con Docker e Podman) e usa `postgres:17-alpine`, già presente
  in locale (soddisfa "16+"). Comando: `podman compose up -d`. Si scartano alternative più leggere (H2/PostgreSQL embedded)
  perché farebbero divergere SQL e migrazioni Flyway dal database reale.
- **Fallback:** se Testcontainers non riconosce Podman, impostare `DOCKER_HOST=npipe:////./pipe/podman-machine-default` e
  `TESTCONTAINERS_RYUK_DISABLED=true`. I test unitari restano comunque indipendenti dai container (spec §10).
- **Altro prerequisito M4:** `JAVA_HOME` deve puntare al JDK 17.

### D-013 — Git solo locale
- **Decisione:** l'utente ha approvato `git init` locale. Nessun remote, nessun push (spec §12).

### D-014 — Etichette temporali del grafico
- **Contesto:** i bucket giornalieri sono giorni **UTC** (spec §5.4). La review `quality-reviewer` ha rilevato che, formattate
  nel fuso del browser, a ovest di UTC le etichette mostravano il giorno precedente. Inoltre nelle 24h il primo e l'ultimo
  bucket (entrambi parziali) avevano la stessa etichetta oraria.
- **Decisione:** per `7d` le etichette sono sempre in UTC e la descrizione indica "daily buckets, UTC days"; per `24h`
  l'asse mostra l'ora locale. Il tooltip mostra sempre la data completa (`formatBucketTooltip`).
- **Conseguenze:** nessuna ambiguità. Un test verifica il caso `America/New_York`.

### D-015 — Service layer con due adapter (`mock` | `api`) già in M2
- **Contesto:** la spec chiede che la UI non conosca l'origine dei dati e che il mock rispetti il contratto API.
- **Decisione:** `services/index.js` sceglie l'adapter in base a `VITE_DATA_SOURCE` ed esporta `dashboardApi`, `monitorsApi`,
  `incidentsApi`. Anche l'adapter `api` (`apiClient` con `fetch` + `ProblemDetail` → `ApiError`) viene implementato in M2.
- **Verifica:** `services/contract.test.js` esegue le stesse chiamate sui due adapter (l'`api` contro handler MSW che rispondono
  con l'output del mock) e confronta forma della risposta, parametri inviati e status di errore. La verifica end-to-end
  con il backend reale è in M5.
- **Conseguenze:** in M5 basterà cambiare `VITE_DATA_SOURCE`; i componenti e gli hook non cambiano.

### D-016 — Mock in-process, MSW solo nei test
- **Alternative:** (a) MSW nel browser (service worker) anche in dev; (b) adapter mock in-process.
- **Decisione:** (b). L'adapter mock è una normale funzione asincrona con latenza abortibile (`VITE_MOCK_LATENCY_MS`) ed errori
  503 simulabili (`VITE_MOCK_FAILURE_RATE`). MSW intercetta `fetch` **solo in Vitest** (`onUnhandledRequest: 'error'`).
- **Motivo:** niente service worker da registrare né file in `public/`, debugging più semplice, nessuna richiesta di rete in demo.
  `onUnhandledRequest: 'error'` fa fallire i test se parte una richiesta non prevista (salvaguardia "nessuna richiesta in uscita").

### D-017 — Lo stato di filtri e paginazione sta nell'URL
- **Decisione:** `range`, `search`, `status`, `sort`, `page` e `size` sono search params (`useSearchParams`). I valori di default
  vengono rimossi dall'URL (`/dashboard` invece di `/dashboard?range=24h`). La pagina nell'URL parte da **1**, quella dell'API da **0**:
  la conversione avviene in un unico punto (`toMonitorsQuery` / `toIncidentsQuery`). Valori non validi nell'URL vengono ignorati
  e sostituiti dal default (nessun crash su URL modificati a mano). Cambiare un filtro riporta a pagina 1.
- **Conseguenze:** link condivisibili e pulsante "indietro" coerente; nessuno stato duplicato fra URL e `useState`.

### D-018 — Ricerca su submit, nessun debounce
- **Decisione:** la casella di ricerca è uno stato locale (bozza) e diventa filtro URL solo con Invio o con il pulsante "Search".
  Quando l'URL cambia dall'esterno (es. "Clear filters"), il form si azzera con `key={filters.search}`, senza `useEffect`.
- **Motivo:** niente timer né effetti da spiegare, nessuna voce di history per ogni tasto premuto. Un debounce si potrà aggiungere
  se servirà, ma con dataset piccoli non porta benefici.

### D-019 — Aggiornamento: polling 60 s + pulsante Refresh
- **Decisione:** la dashboard usa `refetchInterval: 60_000` (spec: 30–60 s), che TanStack Query sospende quando la tab non è visibile.
  Il pulsante "Refresh" nell'header invalida tutte le query (`invalidateQueries()`) e mostra "Refreshing…" tramite `useIsFetching`.
  `staleTime` = 30 s; retry al massimo 1 volta e solo per errori di rete o 5xx (`isRetryableError`), mai per 4xx.
- **Errori durante un refresh:** se esistono dati precedenti restano visibili con un avviso (`StaleDataAlert`, con "Try again"), in ogni
  ramo che li mostra, empty state compresi; `ErrorState` a pagina intera compare solo quando non c'è nulla da mostrare.
  Anche la tabella "Service status" della dashboard (query separata) usa lo stesso intervallo di polling dei KPI.

### D-020 — Error boundary attorno alle pagine
- **Contesto:** durante la verifica visiva un chunk lazy non scaricabile (cache di Vite invalidata da un secondo dev server)
  ha reso la pagina completamente bianca, perché un errore di render non gestito smonta tutto l'albero React.
- **Decisione:** `ErrorBoundary` (class component, in `components/ui`) avvolge l'`<Outlet />` di `AppShell`, con un `ErrorState`
  "This page failed to load" e il pulsante "Reload page". Sidebar e header restano utilizzabili, e la `resetKey` (pathname)
  ripristina la UI quando si cambia pagina.

### D-021 — Validazione condivisa in `lib/validation.js`
- **Decisione:** le regole di spec §5.1 sono funzioni pure (`validateMonitor`) usate sia dal form (feedback immediato) sia dal mock
  backend (`monitorMutations.js`), che le riesegue sempre: il controllo client è una comodità, mai una garanzia.
  Il backend Spring (M4) replicherà le stesse regole e gli stessi messaggi.

### D-022 — Stato del form: `useState` + errori derivati
- **Decisione:** i valori vivono in `useState` (stringhe, come negli `<input>`); gli errori client sono **derivati** a ogni render da
  `validateMonitor(values)` e mostrati solo dopo blur o primo submit. Gli errori del server (`fieldErrors`) sono invece stato,
  così i valori digitati sopravvivono a un salvataggio fallito (J5) e l'errore di un campo sparisce appena lo si modifica.
- **Alternative scartate:** una libreria di form (react-hook-form): nasconderebbe proprio i concetti da imparare.

### D-023 — Toast con Context; Modal con portal
- **Decisione:** `ToastProvider` + `useToast()` è l'unico uso di Context dell'app: qualsiasi componente deve poter annunciare
  "salvato" senza passare callback in mezzo. Regione `aria-live="polite"` (senza `role="status"`, che si confonderebbe con gli spinner).
  `Modal` è un `div role="dialog" aria-modal` renderizzato con `createPortal`, con focus iniziale, trap del Tab, Escape,
  click sul backdrop e ripristino del focus: `<dialog>.showModal()` non è implementato in jsdom e quindi non testabile.
  `ConfirmDialog` mette il focus su **Cancel** (azioni distruttive).

### D-024 — Unsaved-changes guard limitato
- **Contesto:** `useBlocker` di React Router richiede un data router (`createBrowserRouter`); l'app usa `<BrowserRouter>`.
- **Decisione:** `beforeunload` (chiusura/reload) + `ConfirmDialog` sul pulsante Cancel quando il form è modificato. La navigazione
  tramite link interni **non** è bloccata. Migrare a un data router è possibile ma fuori scopo (M6).

### D-025 — Semantica di archive e invalidazioni
- **Decisione:** archive = soft delete (C12). Dopo create/update/archive si invalidano liste monitor e dashboard; dopo update si scrive
  il dettaglio con `setQueryData`; dopo archive si rimuovono dettaglio e checks dalla cache (evita un 404 visibile) e si invalidano
  gli incidenti. Ogni sezione del dettaglio (checks, incidenti) ha query e stati di errore propri.

### D-026 — Rinviati: "Run check" (M3-T5) e Playwright smoke
- **"Run check" (P1):** generare un check cambierebbe lo stato derivato e gli incidenti, i cui id sono derivati dai check; richiede un
  modello di incidenti persistente (M4). Rinviato senza impatto sui criteri di accettazione.
- **Playwright:** non installato; la verifica visiva è fatta con Edge headless (screenshot) più i test RTL/MSW.

### D-027 — Spring Boot 3.5.16 (non 4.x)
- **Contesto:** Spring Initializr oggi propone solo Boot 4.x; la spec (§4) chiede 3.5.x salvo ragioni forti.
- **Decisione:** `spring-boot-starter-parent` **3.5.16** (ultima patch 3.5 su Maven Central), Java 17, Maven Wrapper. Nessuna ragione forte per 4.x.

### D-028 — Schema solo via Flyway; un solo incidente aperto garantito dal DB
- **Decisione:** `V1__create_schema.sql` con vincoli CHECK che rispecchiano la validazione e indice univoco parziale
  `ux_incidents_one_open_per_monitor (monitor_id) WHERE resolved_at IS NULL`. Hibernate in `ddl-auto=validate` (non genera lo schema).
  Le entità usano `UUID monitorId` semplice (niente `@ManyToOne`): meno query nascoste (N+1) e DTO espliciti. Le tabelle sono sempre `public.`.

### D-029 — Stato derivato filtrato in memoria
- **Contesto:** `currentStatus` non è salvato (dipende da `now` e dall'intervallo).
- **Decisione:** `GET /monitors` carica i monitor filtrati (`search`, `enabled`), una sola query per l'ultimo check di ciascuno
  (sottoquery `max(checked_at)`, pareggio → id minore) e filtra/pagina in memoria. Adeguato al volume MVP; con migliaia di monitor
  servirebbe una vista o colonna materializzata.

### D-030 — Validazione manuale e semantica PATCH
- **Decisione:** `MonitorValidator` non usa annotazioni, così i messaggi coincidono con quelli del frontend. PATCH valida il risultato
  **unito** ma riporta solo i campi modificati (più `timeoutMs` se cambia la soglia). Campi sconosciuti → 400 "This field is not
  supported." (`fail-on-unknown-properties`); `mode` diverso da `SIMULATED` → 422; `accept-float-as-int=false` per rifiutare `1.5`.
  `null` in PATCH = campo non inviato; `description: ""` la cancella.

### D-031 — `POST /monitors/{id}/checks/simulate` e `CheckSimulator`
- **Decisione:** genera un check SIMULATED con `RandomGenerator` iniettato (≈5% timeout, 5% HTTP error, 15% lento) e applica
  `IncidentRules` (apre/risolve). Monitor disabilitato → 409. Non fa mai richieste HTTP verso `targetUrl`. Questo chiude anche D-026 lato backend;
  il pulsante "Run check" nella UI resta per M5/M6.

### D-032 — Seeder demo idempotente
- **Decisione:** `DemoDataSeeder` (attivo con `app.seed.enabled`, default true in dev) carica 7 monitor come il mock del frontend solo se la tabella
  è vuota. UUID dei monitor/check derivati dal nome (stabili); le serie sono deterministiche (`Random` con seed). Gli id degli incidenti
  sono casuali. Nei test di integrazione si usa il seed per avere dati realistici.

### D-033 — Build Maven solo da Maven Central (automatico)
- **Contesto:** il `settings.xml` **globale** di Maven (`conf/settings.xml`) mappa tutto sul Nexus aziendale, non raggiungibile senza VPN.
- **Decisione:** file opzionale `backend/.mvn/settings-central.xml` (vuoto, solo Maven Central) da passare **sia** come `-s` sia come `-gs`.
  Non si modificano le impostazioni globali dell'utente. Con VPN attiva si usa il normale `mvnw`.
- **Test e Podman:** Testcontainers funziona con Podman senza `DOCKER_HOST` (pipe compatibile); `TESTCONTAINERS_RYUK_DISABLED=true` per prudenza.

### D-036 — TanStack Query sostituito da `useFetch` / `useAction` (Fase D della semplificazione)
- **Contesto:** il progetto serve a imparare i fondamentali di React; cache, chiavi e invalidazioni di TanStack Query nascondevano `useState`/`useEffect`.
- **Decisione:** `src/hooks/useFetch.js` (useState + useEffect + `AbortController`, stessa forma del risultato: `data`, `error`, `isPending`, `isError`, `isUpdating`, `refetch`),
  `useAction.js` per POST/PATCH/DELETE e un `RefreshContext` (contatore incrementato dal pulsante "Refresh" dell'header e dopo "Run simulated check").
  Il polling della dashboard di 60 s è rimosso (si usa Refresh). Nessuna cache né retry automatici: ogni pagina rilegge i dati quando si apre. `@tanstack/react-query` e `queryKeys`/`queryClient` sono eliminati.
- **Invariati:** design, route, filtri nell'URL (`useSearchParams`), componenti di presentazione, `MonitorForm` (già un solo stato `values` e un `setField`), servizi e adapter. Le D-0xx precedenti su TanStack restano come storia.

### D-034 — I test usano sempre il mock, anche con `.env.local` in modalità `api`
- **Contesto:** Vite carica `.env.local` anche in modalità `test`: con `VITE_DATA_SOURCE=api` i test di pagina chiamavano il backend reale.
- **Decisione:** `vite.config.js` imposta `test.env.VITE_DATA_SOURCE = 'mock'`. I test contro il backend reale sono separati e opt-in (`liveApi.test.js`, saltato senza `VITE_API_BASE_URL` assoluto).

### D-035 — "Run simulated check" in entrambe le modalità
- **Decisione:** `monitors.runCheck(id)` esiste in `apiAdapter` (`POST /monitors/{id}/checks/simulate`) e in `mockAdapter` (`runSimulatedCheck`: aggiunge un check SIMULATED, rideriva gli incidenti, 409 se il monitor è in pausa). Nessuna richiesta verso `targetUrl`.
  Il pulsante in `MonitorDetailPage` è disabilitato in corso/in pausa, mostra `Running…` e, a fine chiamata, invalida dettaglio, check, liste, incidenti e dashboard. Chiude D-026.
## D-037 — E2E in modalità mock su Edge con vite preview (M6)

- **Decisione:** Playwright usa il canale `msedge` (nessun download di browser), dati mock senza latenza/errori, server `vite build` + `vite preview` sulla porta 5199 per non toccare il dev server.
- **Controlli a11y:** axe (WCAG 2 A/AA) e assenza di overflow orizzontale a 1366px e 375px su dashboard, monitors, incidents, nuovo monitor.
- **Fix emerso:** `--color-success` da #13804a a #0f6e3f (contrasto 4.39 → >5:1 sui badge UP).


## D-038 — Il proxy Vite non inoltra l'header Origin

- **Problema:** con il dev server su una porta diversa da 5173 (es. 5174), le POST/PATCH/DELETE verso Spring ricevevano 403 `Invalid CORS request` (le GET passano perché senza Origin).
- **Decisione:** il proxy rimuove `Origin` (la chiamata del browser è same-origin). Il CORS del backend resta limitato a `http://localhost:5173`, senza wildcard.

**Aggiornamento (D-033):** il progetto è autonomo al 100%: `backend/.mvn/maven.config` passa automaticamente `-s`/`-gs` verso un settings vuoto, quindi nessun mirror o Nexus aziendale viene mai usato. Verificato con repository locale vuoto: tutte le dipendenze risolte da `central`.
