# Learning Log — React.js

Diario di apprendimento del progetto API Monitor. Ogni voce collega un **concetto React** al **codice reale**
del repository e, dove utile, a un confronto con **Angular**. L'ultima sezione di ogni milestone suggerisce
come spiegare il lavoro in una demo.

---

## M0 — Setup del progetto

### Vite: dev server e build
- **Cos'è:** Vite serve i moduli ES nativi in sviluppo (avvio istantaneo, HMR) e in produzione crea il bundle
  con Rolldown/Rollup. Il punto d'ingresso è `index.html`, che carica `src/main.jsx`.
- **Nel progetto:** `frontend/vite.config.js` definisce il proxy `/api → backend` (per M5) e la configurazione di Vitest.
- **Angular:** è l'equivalente di `ng serve` e `ng build`. Al posto di `angular.json` ci sono `vite.config.js` e `package.json`.

### Variabili d'ambiente
- Nel codice client finiscono solo le variabili con prefisso `VITE_` (`import.meta.env.VITE_DATA_SOURCE`).
  Tutto quello che entra nel bundle è **pubblico**, quindi niente segreti.
- `DEV_PORT` e `API_PROXY_TARGET` non hanno il prefisso: le legge solo `vite.config.js` (Node), il browser non le vede.
- `src/lib/config.js` legge e **valida** la configurazione in un unico punto, con fallback sicuro su `mock`.

### Qualità automatica
- **ESLint** con `eslint-plugin-react-hooks` controlla le *Rules of Hooks* (gli Hook vanno chiamati sempre al top-level
  e nello stesso ordine) e la purezza del render. Ad esempio, chiamare `Date.now()` durante il render genera un errore.
- **Prettier** gestisce la formattazione; **Vitest** con **Testing Library** gestisce i test.

---

## M1 — Fondamenti React e design system

### 1. JSX
JSX è sintassi JavaScript che viene compilata in chiamate a funzione (`jsx('div', props)`). Le regole principali:
`className` invece di `class`, `{espressione}` per i valori, un solo elemento radice
(o un Fragment `<>…</>`), attributi `aria-*` e `data-*` scritti come in HTML.

```jsx
// features/dashboard/pages/DashboardPage.jsx
<p className={styles.generatedAt}>
  Simulated data generated at{' '}
  <time dateTime={summary.generatedAt}>{formatDateTime(summary.generatedAt)}</time>
</p>
```
**Angular:** il template HTML con `{{ }}` e `[prop]` qui è JSX, cioè JavaScript a tutti gli effetti.
Non serve una sintassi di template separata: `map`, `&&` e il ternario sostituiscono `*ngFor` e `*ngIf`.

### 2. Componenti e props
Un componente è una **funzione** che riceve un oggetto `props` e restituisce JSX. Le props sono in sola lettura,
e i dati scorrono **dall'alto verso il basso**.

```jsx
// components/ui/StatusBadge.jsx: unico punto in cui si renderizza uno stato
export function StatusBadge({ status }) {
  const meta = getMonitorStatusMeta(status)
  return (
    <Badge tone={meta.tone} title={meta.description} data-status={status ?? 'UNKNOWN'}>
      <span aria-hidden="true">{meta.symbol}</span>
      {meta.label}
    </Badge>
  )
}
```
- I valori di default si dichiarano nella destrutturazione: `function Badge({ tone = 'neutral', ...rest })`.
- `...rest` inoltra al DOM attributi come `title` e `data-status`, così il componente resta flessibile.
- **Angular:** le props corrispondono a `@Input()`; le funzioni passate come props (es. `onChange`) sostituiscono `@Output()` + `EventEmitter`.

### 3. Composizione e `children`
Invece di ereditare, in React si **compone**: un componente contenitore riceve contenuto arbitrario tramite `children`
o tramite props che contengono JSX (in pratica "slot" con nome).

```jsx
// DashboardPage.jsx: Card riceve titolo, azioni (JSX) e contenuto (children)
<Card title="Service status" actions={<ButtonLink to="/monitors" variant="secondary" size="sm">View all</ButtonLink>}>
  <MonitorStatusTable monitors={monitors} now={summary.generatedAt} caption="Service status" />
</Card>
```
**Angular:** `children` equivale a `<ng-content>`, mentre `actions={…}` equivale a `<ng-content select="[actions]">`.

### 4. Liste con `map` e `key`
```jsx
// components/ui/SegmentedControl.jsx
{options.map((option) => (
  <label key={option.value}>…</label>
))}
```
- `key` deve essere **stabile e unica** fra elementi fratelli: si usa un id o un valore di dominio, mai l'indice se la lista può cambiare.
  React la usa per capire quali elementi sono stati aggiunti, spostati o rimossi.
- **Angular:** corrisponde a `*ngFor` / `@for` con `track`.

### 5. Rendering condizionale
```jsx
{isNavOpen && <button className={styles.backdrop} aria-label="Close navigation" onClick={dismissNav} />}
{!monitor.enabled && <Badge>Paused</Badge>}                       {/* MonitorStatusTable.jsx */}
['Enabled', monitor.enabled ? 'Yes' : 'No (paused)']              // MonitorDetailPage.jsx
```
- Si usa `&&` per mostrare o nascondere un elemento e il ternario per scegliere fra due alternative.
  Il **return anticipato** serve per gli stati alternativi della pagina (es. `MonitorDetailPage` restituisce
  `<MonitorNotFound />` se l'id non esiste).
- Attenzione: `{count && …}` con `count === 0` renderizza "0". Meglio usare `count > 0 && …`.

### 6. `useState`: stato locale
```jsx
// components/layout/AppShell.jsx
const [isNavOpen, setIsNavOpen] = useState(false)
onToggleNav={() => setIsNavOpen((open) => !open)}   // updater function: usa il valore precedente
```
- Chiamare il setter **pianifica un nuovo render**: lo stato non cambia nella stessa esecuzione della funzione.
- Lo stato si mette nel componente **più in basso che lo condivide fra tutti i figli che ne hanno bisogno**
  (*lifting state up*). `DashboardPage` possiede `range` perché lo usano sia il selettore sia i dati.
- **Angular:** l'equivalente è una proprietà del componente con change detection automatica; i `signal()` sono il concetto più vicino a `useState`.

### 7. Componenti controllati
```jsx
// SegmentedControl: il genitore possiede `value`, il figlio notifica il cambiamento
<SegmentedControl options={TIME_RANGE_OPTIONS} value={range} onChange={setRange} />
```
L'input non ha uno stato proprio: mostra `checked={option.value === value}` e chiama `onChange`. È la base
dei form di M3 (`Input` e `Select` sono già pronti per essere controllati).
**Angular:** il pattern ricorda `[(ngModel)]`, ma qui il binding bidirezionale è **esplicito**: `value` + `onChange`.

### 8. `useEffect`: sincronizzarsi con sistemi esterni
Un effetto serve **solo** quando si parla con qualcosa che React non gestisce, come il DOM globale, una subscription o un timer.
```js
// hooks/useDocumentTitle.js
useEffect(() => {
  document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
}, [title])               // si riesegue solo quando cambia `title`
```
```js
// AppShell.jsx: listener globale con funzione di cleanup
useEffect(() => {
  if (!isNavOpen) return undefined
  sidebarRef.current?.querySelector('a')?.focus()          // sposta il focus nel drawer
  const onKeyDown = (e) => {
    if (e.key !== 'Escape') return
    setIsNavOpen(false)
    menuButtonRef.current?.focus()                         // restituisce il focus al pulsante
  }
  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)   // cleanup
}, [isNavOpen])
```
- **Non** serve un effetto per calcolare dati derivati da props o stato: si calcolano durante il render (vedi `useMemo`).
- **Angular:** l'effetto unisce `ngOnInit`/`ngOnChanges` (setup) e `ngOnDestroy` (cleanup), ma è legato alle **dipendenze**, non al ciclo di vita.

### 9. Custom Hook
Un custom Hook è una funzione `useQualcosa` che **riusa logica con stato**, non UI.
- `useDocumentTitle(title)`: riutilizzato da `PageHeader`, quindi ogni pagina aggiorna il titolo della tab senza codice duplicato.
- `useDemoDashboard(range)`: nasconde **da dove** arrivano i dati. In M2 il suo corpo diventerà `useQuery` (TanStack Query)
  e i componenti di presentazione non cambieranno.
**Angular:** è il ruolo di un service iniettabile, ma senza DI: si importa e si chiama.

### 10. `useMemo`: evitare calcoli ripetuti
```js
const summary = useMemo(() => getDemoDashboardSummary(range), [range])
```
L'aggregazione di circa 2.500 check viene ricalcolata solo quando cambia `range`. `useMemo` è un'**ottimizzazione**,
non una garanzia semantica: il codice deve funzionare anche senza.

### 11. Routing con React Router
```jsx
// app/AppRoutes.jsx
<Route element={<AppShell />}>                       {/* layout route */}
  <Route index element={<Navigate to="/dashboard" replace />} />
  <Route path="monitors">
    <Route index element={<MonitorsPage />} />
    <Route path=":monitorId" element={<MonitorDetailPage />} />
  </Route>
  <Route path="*" element={<NotFoundPage />} />
</Route>
```
- La **layout route** renderizza `AppShell`, e `<Outlet />` (dentro `<main>`) mostra la pagina figlia corrispondente.
- `useParams()` legge `:monitorId`. `NavLink` aggiunge `aria-current="page"` al link attivo.
- `AppRoutes` è separato da `<BrowserRouter>`, così nei test può essere avvolto in `<MemoryRouter initialEntries={['/x']}>`.
- **Angular:** `Routes[]` diventa JSX; `<router-outlet>` diventa `<Outlet />`; `routerLinkActive` diventa `NavLink`; `ActivatedRoute.params` diventa `useParams()`.

### 12. Code splitting con `lazy` e `Suspense`
```jsx
// features/dashboard/components/ResponseTimeChart.jsx
const ResponseTimeLineChart = lazy(() => import('./ResponseTimeLineChart.jsx'))
<Suspense fallback={<Skeleton height="100%" />}>
  <ResponseTimeLineChart data={data} />
</Suspense>
```
Recharts (~366 kB) viene scaricato solo quando serve il grafico, e intanto si vede uno skeleton.
**Angular:** è simile a `loadComponent` / `@defer`.

### 13. Separare logica pura e UI
Le regole di dominio (stato `UNKNOWN` per staleness, P95 nearest-rank, bucket del trend, apertura e chiusura degli incidenti)
sono **funzioni pure** in `services/mock/domain.js`, senza React. Si testano in isolamento e il backend M4 le replicherà.
I componenti si limitano a **mostrare** i dati.

### 14. Accessibilità nei componenti
- Lo stato non si comunica mai solo con il colore: `StatusBadge` mostra testo + simbolo.
- `Card` usa `useId()` per collegare `aria-labelledby` al titolo in modo univoco.
- `SegmentedControl` usa radio nativi, quindi la navigazione con le frecce funziona senza codice extra.
- Il grafico ha sempre una `figcaption` con un riassunto testuale. Le etichette dei 7 giorni sono **giorni UTC**, coerenti con i bucket; senza questa scelta, a ovest di UTC risulterebbero spostate di un giorno.
- `ErrorState` usa `role="alert"`; il menu mobile usa `aria-expanded` e `aria-controls`; c'è uno *skip link* al contenuto.

### 15. `useRef` e ref come prop (React 19)
`useRef` restituisce un oggetto `{ current }` che **persiste fra i render senza provocarne di nuovi**. Qui serve per
accedere ai nodi DOM e gestire il focus:
```jsx
// AppShell.jsx
const menuButtonRef = useRef(null)
<Header menuButtonRef={menuButtonRef} … />   // Header: <Button ref={menuButtonRef} …/>
<Sidebar ref={sidebarRef} … />              // Sidebar: function Sidebar({ ref, … }) → <aside ref={ref}>
```
- In React 19 `ref` è una **prop normale** dei componenti funzione, quindi non serve più `forwardRef`.
- Quando il drawer viene chiuso con Escape o con il backdrop, il focus torna al pulsante del menu. Dopo una
  navigazione passa al `<main>`, perché il link che aveva il focus viene nascosto.
- **Angular:** l'equivalente è `@ViewChild` / `viewChild()` con `ElementRef`.

### 16. Test con Testing Library
```js
const { user } = renderApp('/dashboard')
await user.click(screen.getByRole('radio', { name: '7d' }))
expect(screen.getByText(/daily buckets/)).toBeInTheDocument()
```
- I test interrogano la pagina **come un utente**, tramite ruoli e nomi accessibili, non classi CSS o dettagli interni.
- `findBy*` attende gli elementi asincroni, come il grafico lazy. `getBy*` lancia un errore se l'elemento non c'è
  o se ce ne sono più di uno. È successo in un test: "Orders API" compare due volte nella dashboard e la soluzione
  è stata restringere la query con `within(table)`.

### Come spiegarlo in una demo (M1)
> "La UI è composta da piccoli componenti riutilizzabili (`Button`, `Card`, `StatusBadge`, `DataTable`…) che ricevono
> dati tramite props. Le pagine sono *container*: possiedono lo stato, ad esempio il range 24h/7d, e lo passano ai figli.
> Il routing usa una *layout route* con `Outlet`. I dati sono simulati, deterministici e sempre etichettati come tali.
> Le regole di calcolo sono funzioni pure testate, che il backend Spring replicherà. Nel prossimo step il custom Hook
> `useDemoDashboard` diventerà una query TanStack verso un service layer, senza modificare i componenti di presentazione."

### Domande aperte per approfondire
- Quando spostare lo stato nell'URL invece di usare `useState`? (Risposta in M2 con `useSearchParams`.)
- Server state e client state: perché TanStack Query e non `useEffect` + `fetch`? (M2.)
- Il React Compiler rende superfluo `useMemo`? (Lettura consigliata: react.dev → *React Compiler*.)

## M2 — Server state, URL state e service layer

> Nota: `useDemoDashboard` e il `useMemo` citati in M1 (§9–§10) sono stati sostituiti da `useDashboardSummary` (TanStack Query).
> I componenti di presentazione (`KpiCard`, `ResponseTimeChart`, …) non sono cambiati: era l'obiettivo del custom Hook.

### 1. Server state vs UI state
- **UI state:** esiste solo nel browser (drawer aperto, testo che si sta digitando). Si gestisce con `useState`.
- **Server state:** è una *copia* di dati che appartengono al server. Può essere obsoleta, va ricaricata, può fallire e
  va condivisa fra componenti. Gestirla a mano con `useState` + `useEffect` + `fetch` richiede di scrivere cache,
  deduplica, annullamento, retry e race condition: è il lavoro che fa **TanStack Query**.
- **Angular:** `HttpClient` + service con `BehaviorSubject`/`shareReplay` o signals. TanStack Query è la cache già pronta,
  con un'API dichiarativa invece degli operatori RxJS.

### 2. `useQuery` e le query key
```js
// features/dashboard/hooks/useDashboardSummary.js
useQuery({
  queryKey: queryKeys.dashboard.summary(range),          // ['dashboard', 'summary', { range }]
  queryFn: ({ signal }) => dashboardApi.getSummary({ range }, { signal }),
  placeholderData: keepPreviousData,
  refetchInterval: 60_000,
})
```
- La **key** identifica il dato in cache: se `range` cambia, cambia la key e parte una nuova richiesta. Tornando su un range
  già visto la risposta è immediata.
- Il `signal` (AbortController) annulla la richiesta se il componente si smonta o la key cambia: niente race condition.
- `keepPreviousData` lascia a schermo i dati precedenti mentre arrivano i nuovi (`isPlaceholderData`), evitando
  uno skeleton a ogni cambio pagina. `UpdatingRegion` li mostra attenuati con `aria-busy`.
- Le key sono definite in un unico file (`lib/queryKeys.js`) e sono gerarchiche: in M3, dopo una mutation, basterà
  `invalidateQueries({ queryKey: ['monitors'] })`.
- **Angular:** lo `switchMap` su `route.queryParams` che annulla la richiesta precedente si ottiene qui gratis dalla key.

### 3. Stati loading / error / empty come rami di render
```jsx
if (query.isPending) return <LoadingState label="Loading monitors…" />
if (query.isError && !query.data) return <ErrorState title="Monitors unavailable" onRetry={() => query.refetch()} />
if (page.totalElements === 0) return <EmptyState … />
```
- `isError && !data`: se un **refresh** fallisce, TanStack Query conserva i dati precedenti. Si mostra quindi un avviso
  (`<StaleDataAlert query={query}>`, che non renderizza nulla negli altri casi) invece di sostituire la pagina con un errore.
- Empty state diversi per casi diversi: "No monitors yet", "No monitors match your filters" (con "Clear filters") e
  "This page is empty" (pagina oltre l'ultima, con "Go to first page").

### 4. L'URL come stato (`useSearchParams`)
```js
const [searchParams, setSearchParams] = useSearchParams()
const filters = readMonitorListParams(searchParams)      // valore DERIVATO, non copiato in useState
setSearchParams((current) => withParams(current, updates, URL_DEFAULTS))
```
- Se un dato deve sopravvivere a refresh e link condivisi, o funzionare col tasto "indietro", va nell'URL. In quel caso
  **non** si duplica in `useState`: lo si legge a ogni render.
- I valori non validi (`?page=abc`) diventano il default; i default vengono rimossi dall'URL.
- **Angular:** `ActivatedRoute.queryParamMap` + `router.navigate([], { queryParams, queryParamsHandling: 'merge' })`.

### 5. `useEffect` o valore derivato?
Nessun nuovo `useEffect` in M2. Alcuni esempi:
- "Quando cambiano i filtri ricarica i dati" → si risolve con la query key, non con un effetto.
- "Quando l'URL cambia, azzera la casella di ricerca" → si risolve con `key={filters.search}`: React rimonta il form con lo stato iniziale.
- "Calcola il numero di pagine" → `Math.ceil(total / size)` durante il render.

Regola: un effetto serve solo per sincronizzarsi con qualcosa **fuori** da React (DOM, listener, timer). Se il valore si
può calcolare da props/stato, si calcola durante il render.

### 6. `key` per azzerare lo stato di un componente
```jsx
<SearchForm key={filters.search} initialValue={filters.search} onSearch={onSearch} />
```
Quando la `key` cambia, React considera il componente un componente **nuovo**: lo smonta e lo rimonta, quindi
`useState(initialValue)` riparte dal valore aggiornato. È il modo idiomatico per "resettare un form", senza effetti.

### 7. Render prop
```jsx
<MonitorLoader monitorId={monitorId}>
  {(monitor) => <MonitorDetails monitor={monitor} />}
</MonitorLoader>
```
`MonitorLoader` gestisce caricamento, 404 ed errore. Il figlio è una **funzione** che riceve il monitor già caricato, quindi
dettaglio e form di modifica condividono la stessa logica senza duplicarla. **Angular:** è simile a un `ng-template` con contesto.

### 8. Inizializzatore lazy di `useState`
```js
const [queryClient] = useState(() => createQueryClient())
```
La funzione viene eseguita **una sola volta**. Con `useState(createQueryClient())` il client verrebbe ricreato a ogni render
(e poi scartato). Si usa `useState` invece di una costante di modulo perché ogni test può creare il proprio client.

### 9. Error boundary (class component)
Un errore durante il render, ad esempio un chunk lazy non scaricabile, smonta **tutta** l'app e lascia una pagina bianca.
`ErrorBoundary` lo intercetta con `static getDerivedStateFromError` e mostra un fallback. È l'unico caso in cui si scrive
ancora un class component: non esiste un Hook equivalente. Non intercetta errori in event handler o codice asincrono:
quelli delle query sono gestiti da TanStack Query (`isError`).
**Angular:** è un `ErrorHandler` globale, ma con un ambito limitato a un sottoalbero.

### 10. Test con MSW e test "di contratto"
- **MSW** intercetta `fetch` a livello di rete: si testa l'adapter `api` reale (URL, query string, parsing di `ProblemDetail`) senza
  mockare `fetch` a mano. Con `onUnhandledRequest: 'error'` ogni richiesta non prevista fa fallire il test.
- `contract.test.js` esegue le stesse chiamate su adapter `mock` e `api` e confronta i risultati: garantisce che il mock
  rispetti il contratto che il backend M4 implementerà.
- Nei test di pagina, `vi.spyOn(monitorsApi, 'list').mockRejectedValueOnce(…)` simula un errore. Si verifica poi che
  "Try again" ricarichi i dati.

### Come spiegarlo in una demo (M2)
> "I componenti non sanno da dove arrivano i dati: chiamano hook come `useMonitors(params)`, che usano TanStack Query
> sopra un service layer. Una variabile d'ambiente sceglie fra adapter mock e API reale, e un test di contratto verifica che
> si comportino allo stesso modo. Filtri e paginazione sono nell'URL, quindi un link riproduce la stessa vista. Ogni lista
> ha stati di caricamento, errore con retry e vuoto distinti."

### Domande aperte (risposte)
- *Quando usare l'URL invece di `useState`?* Quando lo stato deve sopravvivere al refresh, essere condivisibile o seguire
  la history (§4).
- *Perché TanStack Query e non `useEffect` + `fetch`?* Per cache, annullamento, retry, polling e dati precedenti durante il
  caricamento (§1–§2).

## M3 — Form, mutation, dialog e toast

### 1. Form controllato
Ogni `<input>` ha `value` e `onChange` collegati a `useState`: React è l'unica fonte di verità. Gli errori client **non** sono stato:
si calcolano a ogni render da `validateMonitor(values)` (stato derivato, niente da sincronizzare). Si mostrano dopo `onBlur`
o al primo submit. **Angular:** è l'equivalente di un Reactive Form, ma senza `FormControl`/`Validators`: valori e validatori sono
semplici dati e funzioni.

### 2. Callback props
`MonitorForm` non sa se sta creando o modificando: riceve `onSubmit(payload)` e `onCancel()`. Il genitore (`MonitorFormPage`)
decide cosa significa salvare. **Angular:** `@Output() EventEmitter`.

### 3. Immutabilità
`setValues((current) => ({ ...current, [field]: value }))` crea un nuovo oggetto; non si modifica mai quello esistente. Così React
rileva il cambiamento e i confronti (es. `isDirty`) restano affidabili.

### 4. Mutation e invalidazione
`useMutation` esegue POST/PATCH/DELETE. Dopo il successo si invalidano le query che mostrano dati ormai vecchi
(`invalidateQueries`): TanStack Query ricarica quelle visibili. `mutateAsync` restituisce una Promise: il form la attende in
`try/catch` e, se fallisce, conserva i valori e mostra `fieldErrors` del server (journey J5).

### 5. Context solo dove serve
`ToastProvider` è l'unico Context dell'app: qualsiasi componente può chiamare `useToast()` senza prop drilling. Il valore è
memoizzato (`useMemo`/`useCallback`) per non far riprodurre il render a tutti i consumer. **Angular:** un service `providedIn: 'root'`.

### 6. Portal, focus e accessibilità
`Modal` usa `createPortal` per uscire dal DOM del genitore (niente `overflow`/`z-index` che lo tagliano). Il focus è gestito in un
`useEffect` (sistema esterno al render): si sposta nel dialog, resta intrappolato con Tab, torna all'elemento che lo ha aperto.
`ConfirmDialog` dà il focus a **Cancel**, così un Invio distratto non conferma un'azione distruttiva.

### 7. Errori isolati per sezione
Checks e incidenti del dettaglio sono due query separate, ciascuna con loading/errore/vuoto propri: un errore in una sezione non
svuota l'intera pagina.

### Come spiegarlo in una demo (M3)
> "Il form è controllato: lo stato è in `useState` e gli errori sono derivati dalle stesse regole che usa il backend mock.
> Salvare è una mutation che invalida le liste; se il server rifiuta, i valori restano e l'errore compare sul campo. Archiviare
> passa da un dialog accessibile, e l'esito arriva come toast."

### Domande aperte (risposte)
- *Perché non una libreria di form?* Per imparare i controlled component; con molti form conviene valutarne una (D-022).
- *Perché non `useBlocker`?* Richiede un data router (D-024).

---

## M4 — Backend Spring Boot (confronto con Angular/React)

Il backend non è React, ma il frontend lo consumerà in M5. Concetti utili (con il parallelo Angular/.NET per chi li conosce):

- **Controller → Service → Repository** (come componente → servizio Angular → HttpClient): il controller traduce HTTP, il service contiene le regole,
  il repository parla col DB. I DTO (`record`) sono il contratto JSON; le entità JPA non escono mai dall'API.
- **Iniezione delle dipendenze** nel costruttore (come in Angular): `Clock` e `RandomGenerator` sono bean, quindi i test li controllano.
- **`@RestControllerAdvice`** = un solo `HttpInterceptor` degli errori: tutte le eccezioni diventano `ProblemDetail` (RFC 7807) con `fieldErrors`,
  che il frontend (M3) già mappa sui campi del form.
- **Flyway** = migrazioni versionate; il frontend ha un'idea simile con i dati demo deterministici.
- **Testcontainers** avvia un vero PostgreSQL per i test: più fedele di H2. Nel frontend l'equivalente è MSW (finto server) per i test.
- **Contratto condiviso:** le stesse regole (stato `UNKNOWN` dopo 3×intervallo, p95 nearest-rank, messaggi di validazione) vivono sia in
  `domain.js` sia in Java; i test di entrambi documentano lo stesso comportamento.
## M5 e semplificazione — fetch con `useEffect`, Context e pulsante "Run check"

- **Perché togliere TanStack Query:** per imparare i fondamentali conviene vedere `useState` + `useEffect` + `fetch` senza cache. `useFetch` fa tre cose:
  salva il risultato in `useState`, avvia la richiesta in `useEffect` e la annulla con `AbortController` nella funzione di cleanup.
- **Race condition:** se gli argomenti cambiano mentre una richiesta è in volo, la risposta vecchia viene ignorata (`controller.signal.aborted`). Ha un test dedicato.
- **Context:** `RefreshContext` è un contatore condiviso; il pulsante Refresh lo incrementa e ogni `useFetch` lo ha tra le dipendenze dell'effetto.
  Context e Provider vanno in file separati (regola `react-refresh`).
- **Stato derivato:** `isPending`, `isError`, `isUpdating` si calcolano a ogni render dal risultato salvato, senza altri `useState` da sincronizzare.
- **Scritture:** `useAction` avvolge una funzione async, tiene `isPending`/`isError` e rilancia l'errore; la pagina decide cosa fare (toast, navigate).
- **Vite e `.env.local`:** viene letto anche dai test. Per questo i test forzano `VITE_DATA_SOURCE=mock` (D-034).
- **Dati vecchi = UNKNOWN:** nessuno scheduler, quindi dopo un po' tutti i monitor risultano `UNKNOWN`; "Run simulated check" (`POST …/checks/simulate`) produce un nuovo check.
- **Limiti:** niente cache né retry; il Refresh non mostra più uno spinner globale.
- Materiali: [DEMO_SCRIPT.md](DEMO_SCRIPT.md) e [REACT_LEARNING_NOTES.md](REACT_LEARNING_NOTES.md).

## M6 — Qualità

- Test end-to-end con Playwright: simulano un utente reale nel browser (percorso completo create → check → edit → archive).
- axe-core trova problemi di accessibilità automaticamente: qui un contrasto colori insufficiente nei badge.
- Le selezioni per ruolo (`getByRole`) sono più robuste e testano anche l'accessibilità; `exact: true` evita ambiguità tra titoli simili.
- CI: GitHub Actions con job frontend, e2e e backend.

