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
