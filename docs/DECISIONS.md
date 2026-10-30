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
