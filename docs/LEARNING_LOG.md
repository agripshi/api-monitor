# Learning Log — React.js

Learning journal for the API Monitor project. Each entry links a **React concept** to the **real code**
in the repository and, where useful, to a comparison with **Angular**. The last section of each milestone suggests
how to explain the work in a demo.

---

## M0 — Project setup

### Vite: dev server and build
- **What it is:** Vite serves native ES modules in development (instant startup, HMR) and creates the production bundle
  with Rolldown/Rollup. The entry point is `index.html`, which loads `src/main.jsx`.
- **In the project:** `frontend/vite.config.js` defines the `/api → backend` proxy (for M5) and the Vitest configuration.
- **Angular:** it is the equivalent of `ng serve` and `ng build`. Instead of `angular.json` there are `vite.config.js` and `package.json`.

### Environment variables
- Only variables with the `VITE_` prefix end up in client code (`import.meta.env.VITE_DATA_SOURCE`).
  Everything that goes into the bundle is **public**, so no secrets.
- `DEV_PORT` and `API_PROXY_TARGET` have no prefix: only `vite.config.js` (Node) reads them, the browser never sees them.
- `src/lib/config.js` reads and **validates** the configuration in a single place, with a safe fallback to `mock`.

### Automated quality
- **ESLint** with `eslint-plugin-react-hooks` checks the *Rules of Hooks* (Hooks must always be called at the top level
  and in the same order) and render purity. For example, calling `Date.now()` during render raises an error.
- **Prettier** handles formatting; **Vitest** with **Testing Library** handles tests.

---

## M1 — React fundamentals and design system

### 1. JSX
JSX is JavaScript syntax that is compiled into function calls (`jsx('div', props)`). The main rules:
`className` instead of `class`, `{expression}` for values, a single root element
(or a Fragment `<>…</>`), and `aria-*` and `data-*` attributes written as in HTML.

```jsx
// features/dashboard/pages/DashboardPage.jsx
<p className={styles.generatedAt}>
  Simulated data generated at{' '}
  <time dateTime={summary.generatedAt}>{formatDateTime(summary.generatedAt)}</time>
</p>
```
**Angular:** the HTML template with `{{ }}` and `[prop]` is here JSX, that is, plain JavaScript.
No separate template syntax is needed: `map`, `&&` and the ternary replace `*ngFor` and `*ngIf`.

### 2. Components and props
A component is a **function** that receives a `props` object and returns JSX. Props are read-only,
and data flows **top-down**.

```jsx
// components/ui/StatusBadge.jsx: the only place where a status is rendered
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
- Default values are declared in the destructuring: `function Badge({ tone = 'neutral', ...rest })`.
- `...rest` forwards attributes such as `title` and `data-status` to the DOM, so the component stays flexible.
- **Angular:** props correspond to `@Input()`; functions passed as props (e.g. `onChange`) replace `@Output()` + `EventEmitter`.

### 3. Composition and `children`
Instead of inheriting, React **composes**: a container component receives arbitrary content through `children`
or through props that contain JSX (in practice, named "slots").

```jsx
// DashboardPage.jsx: Card receives a title, actions (JSX) and content (children)
<Card title="Service status" actions={<ButtonLink to="/monitors" variant="secondary" size="sm">View all</ButtonLink>}>
  <MonitorStatusTable monitors={monitors} now={summary.generatedAt} caption="Service status" />
</Card>
```
**Angular:** `children` is equivalent to `<ng-content>`, while `actions={…}` is equivalent to `<ng-content select="[actions]">`.

### 4. Lists with `map` and `key`
```jsx
// components/ui/SegmentedControl.jsx
{options.map((option) => (
  <label key={option.value}>…</label>
))}
```
- `key` must be **stable and unique** among siblings: use an id or a domain value, never the index if the list can change.
  React uses it to work out which elements were added, moved or removed.
- **Angular:** corresponds to `*ngFor` / `@for` with `track`.

### 5. Conditional rendering
```jsx
{isNavOpen && <button className={styles.backdrop} aria-label="Close navigation" onClick={dismissNav} />}
{!monitor.enabled && <Badge>Paused</Badge>}                       {/* MonitorStatusTable.jsx */}
['Enabled', monitor.enabled ? 'Yes' : 'No (paused)']              // MonitorDetailPage.jsx
```
- Use `&&` to show or hide an element and the ternary to choose between two alternatives.
  The **early return** is used for the page's alternative states (e.g. `MonitorDetailPage` returns
  `<MonitorNotFound />` if the id does not exist).
- Beware: `{count && …}` with `count === 0` renders "0". Better to use `count > 0 && …`.

### 6. `useState`: local state
```jsx
// components/layout/AppShell.jsx
const [isNavOpen, setIsNavOpen] = useState(false)
onToggleNav={() => setIsNavOpen((open) => !open)}   // updater function: uses the previous value
```
- Calling the setter **schedules a new render**: the state does not change within the same run of the function.
- State goes in the **lowest component that is shared by all the children that need it**
  (*lifting state up*). `DashboardPage` owns `range` because both the selector and the data use it.
- **Angular:** the equivalent is a component property with automatic change detection; `signal()` is the concept closest to `useState`.

### 7. Controlled components
```jsx
// SegmentedControl: the parent owns `value`, the child notifies the change
<SegmentedControl options={TIME_RANGE_OPTIONS} value={range} onChange={setRange} />
```
The input has no state of its own: it shows `checked={option.value === value}` and calls `onChange`. This is the basis
of the M3 forms (`Input` and `Select` are already ready to be controlled).
**Angular:** the pattern resembles `[(ngModel)]`, but here the two-way binding is **explicit**: `value` + `onChange`.

### 8. `useEffect`: synchronizing with external systems
An effect is needed **only** when talking to something React does not manage, such as the global DOM, a subscription or a timer.
```js
// hooks/useDocumentTitle.js
useEffect(() => {
  document.title = title ? `${title} · ${APP_NAME}` : APP_NAME
}, [title])               // re-runs only when `title` changes
```
```js
// AppShell.jsx: global listener with cleanup function
useEffect(() => {
  if (!isNavOpen) return undefined
  sidebarRef.current?.querySelector('a')?.focus()          // moves focus into the drawer
  const onKeyDown = (e) => {
    if (e.key !== 'Escape') return
    setIsNavOpen(false)
    menuButtonRef.current?.focus()                         // returns focus to the button
  }
  document.addEventListener('keydown', onKeyDown)
  return () => document.removeEventListener('keydown', onKeyDown)   // cleanup
}, [isNavOpen])
```
- An effect is **not** needed to compute data derived from props or state: compute it during render (see `useMemo`).
- **Angular:** the effect combines `ngOnInit`/`ngOnChanges` (setup) and `ngOnDestroy` (cleanup), but it is tied to **dependencies**, not to the lifecycle.

### 9. Custom Hooks
A custom Hook is a `useSomething` function that **reuses stateful logic**, not UI.
- `useDocumentTitle(title)`: reused by `PageHeader`, so every page updates the tab title without duplicated code.
- `useDemoDashboard(range)`: hides **where** the data comes from. In M2 its body will become `useQuery` (TanStack Query)
  and the presentation components will not change.
**Angular:** it plays the role of an injectable service, but without DI: you import it and call it.

### 10. `useMemo`: avoiding repeated computations
```js
const summary = useMemo(() => getDemoDashboardSummary(range), [range])
```
The aggregation of about 2,500 checks is recomputed only when `range` changes. `useMemo` is an **optimization**,
not a semantic guarantee: the code must work without it too.

### 11. Routing with React Router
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
- The **layout route** renders `AppShell`, and `<Outlet />` (inside `<main>`) shows the matching child page.
- `useParams()` reads `:monitorId`. `NavLink` adds `aria-current="page"` to the active link.
- `AppRoutes` is separate from `<BrowserRouter>`, so in tests it can be wrapped in `<MemoryRouter initialEntries={['/x']}>`.
- **Angular:** `Routes[]` becomes JSX; `<router-outlet>` becomes `<Outlet />`; `routerLinkActive` becomes `NavLink`; `ActivatedRoute.params` becomes `useParams()`.

### 12. Code splitting with `lazy` and `Suspense`
```jsx
// features/dashboard/components/ResponseTimeChart.jsx
const ResponseTimeLineChart = lazy(() => import('./ResponseTimeLineChart.jsx'))
<Suspense fallback={<Skeleton height="100%" />}>
  <ResponseTimeLineChart data={data} />
</Suspense>
```
Recharts (~366 kB) is downloaded only when the chart is needed, and meanwhile a skeleton is shown.
**Angular:** it is similar to `loadComponent` / `@defer`.

### 13. Separating pure logic and UI
The domain rules (`UNKNOWN` status for staleness, nearest-rank P95, trend buckets, incident opening and closing)
are **pure functions** in `services/mock/domain.js`, with no React. They are tested in isolation and the M4 backend will replicate them.
Components just **display** the data.

### 14. Accessibility in components
- Status is never conveyed by color alone: `StatusBadge` shows text + a symbol.
- `Card` uses `useId()` to link `aria-labelledby` to the title uniquely.
- `SegmentedControl` uses native radios, so arrow-key navigation works with no extra code.
- The chart always has a `figcaption` with a text summary. The labels for the 7 days are **UTC days**, consistent with the buckets; without this choice, west of UTC they would be shifted by one day.
- `ErrorState` uses `role="alert"`; the mobile menu uses `aria-expanded` and `aria-controls`; there is a *skip link* to the content.

### 15. `useRef` and ref as a prop (React 19)
`useRef` returns a `{ current }` object that **persists across renders without triggering new ones**. Here it is used to
access DOM nodes and manage focus:
```jsx
// AppShell.jsx
const menuButtonRef = useRef(null)
<Header menuButtonRef={menuButtonRef} … />   // Header: <Button ref={menuButtonRef} …/>
<Sidebar ref={sidebarRef} … />              // Sidebar: function Sidebar({ ref, … }) → <aside ref={ref}>
```
- In React 19 `ref` is a **normal prop** of function components, so `forwardRef` is no longer needed.
- When the drawer is closed with Escape or via the backdrop, focus returns to the menu button. After a
  navigation it moves to `<main>`, because the link that had focus gets hidden.
- **Angular:** the equivalent is `@ViewChild` / `viewChild()` with `ElementRef`.

### 16. Testing with Testing Library
```js
const { user } = renderApp('/dashboard')
await user.click(screen.getByRole('radio', { name: '7d' }))
expect(screen.getByText(/daily buckets/)).toBeInTheDocument()
```
- Tests query the page **like a user would**, through roles and accessible names, not CSS classes or internal details.
- `findBy*` waits for asynchronous elements, such as the lazy chart. `getBy*` throws an error if the element is missing
  or if there is more than one. This happened in a test: "Orders API" appears twice on the dashboard and the fix
  was to narrow the query with `within(table)`.

### How to explain it in a demo (M1)
> "The UI is made of small reusable components (`Button`, `Card`, `StatusBadge`, `DataTable`…) that receive
> data through props. Pages are *containers*: they own the state, for example the 24h/7d range, and pass it to their children.
> Routing uses a *layout route* with `Outlet`. The data is simulated, deterministic and always labeled as such.
> The calculation rules are tested pure functions, which the Spring backend will replicate. In the next step the custom Hook
> `useDemoDashboard` will become a TanStack query against a service layer, without changing the presentation components."

### Open questions to explore further
- When should state move into the URL instead of using `useState`? (Answered in M2 with `useSearchParams`.)
- Server state and client state: why TanStack Query and not `useEffect` + `fetch`? (M2.)
- Does the React Compiler make `useMemo` unnecessary? (Recommended reading: react.dev → *React Compiler*.)

## M2 — Server state, URL state and service layer

> Note: `useDemoDashboard` and the `useMemo` mentioned in M1 (§9–§10) have been replaced by `useDashboardSummary` (TanStack Query).
> The presentation components (`KpiCard`, `ResponseTimeChart`, …) did not change: that was the goal of the custom Hook.

### 1. Server state vs UI state
- **UI state:** exists only in the browser (open drawer, text being typed). It is managed with `useState`.
- **Server state:** is a *copy* of data that belongs to the server. It can become stale, needs reloading, can fail and
  must be shared across components. Handling it by hand with `useState` + `useEffect` + `fetch` requires writing cache,
  deduplication, cancellation, retry and race-condition handling: that is the work **TanStack Query** does.
- **Angular:** `HttpClient` + a service with `BehaviorSubject`/`shareReplay` or signals. TanStack Query is the ready-made cache,
  with a declarative API instead of RxJS operators.

### 2. `useQuery` and query keys
```js
// features/dashboard/hooks/useDashboardSummary.js
useQuery({
  queryKey: queryKeys.dashboard.summary(range),          // ['dashboard', 'summary', { range }]
  queryFn: ({ signal }) => dashboardApi.getSummary({ range }, { signal }),
  placeholderData: keepPreviousData,
  refetchInterval: 60_000,
})
```
- The **key** identifies the data in the cache: if `range` changes, the key changes and a new request starts. Going back to a range
  already seen, the response is immediate.
- The `signal` (AbortController) cancels the request if the component unmounts or the key changes: no race conditions.
- `keepPreviousData` leaves the previous data on screen while the new data arrives (`isPlaceholderData`), avoiding
  a skeleton on every page change. `UpdatingRegion` shows it dimmed with `aria-busy`.
- Keys are defined in a single file (`lib/queryKeys.js`) and are hierarchical: in M3, after a mutation,
  `invalidateQueries({ queryKey: ['monitors'] })` is enough.
- **Angular:** the `switchMap` on `route.queryParams` that cancels the previous request is obtained here for free from the key.

### 3. Loading / error / empty states as render branches
```jsx
if (query.isPending) return <LoadingState label="Loading monitors…" />
if (query.isError && !query.data) return <ErrorState title="Monitors unavailable" onRetry={() => query.refetch()} />
if (page.totalElements === 0) return <EmptyState … />
```
- `isError && !data`: if a **refresh** fails, TanStack Query keeps the previous data. A warning is therefore shown
  (`<StaleDataAlert query={query}>`, which renders nothing in other cases) instead of replacing the page with an error.
- Different empty states for different cases: "No monitors yet", "No monitors match your filters" (with "Clear filters") and
  "This page is empty" (page beyond the last, with "Go to first page").

### 4. The URL as state (`useSearchParams`)
```js
const [searchParams, setSearchParams] = useSearchParams()
const filters = readMonitorListParams(searchParams)      // DERIVED value, not copied into useState
setSearchParams((current) => withParams(current, updates, URL_DEFAULTS))
```
- If a piece of data must survive refreshes and shared links, or work with the "back" button, it goes in the URL. In that case
  it is **not** duplicated in `useState`: it is read on every render.
- Invalid values (`?page=abc`) become the default; defaults are removed from the URL.
- **Angular:** `ActivatedRoute.queryParamMap` + `router.navigate([], { queryParams, queryParamsHandling: 'merge' })`.

### 5. `useEffect` or derived value?
No new `useEffect` in M2. Some examples:
- "When the filters change, reload the data" → solved with the query key, not with an effect.
- "When the URL changes, reset the search box" → solved with `key={filters.search}`: React remounts the form with its initial state.
- "Compute the number of pages" → `Math.ceil(total / size)` during render.

Rule: an effect is only for synchronizing with something **outside** React (DOM, listeners, timers). If the value can
be computed from props/state, compute it during render.

### 6. `key` to reset a component's state
```jsx
<SearchForm key={filters.search} initialValue={filters.search} onSearch={onSearch} />
```
When the `key` changes, React treats the component as a **new** component: it unmounts and remounts it, so
`useState(initialValue)` starts again from the updated value. This is the idiomatic way to "reset a form", without effects.

### 7. Render prop
```jsx
<MonitorLoader monitorId={monitorId}>
  {(monitor) => <MonitorDetails monitor={monitor} />}
</MonitorLoader>
```
`MonitorLoader` handles loading, 404 and errors. The child is a **function** that receives the already loaded monitor, so
the detail view and the edit form share the same logic without duplicating it. **Angular:** it is similar to an `ng-template` with context.

### 8. Lazy initializer of `useState`
```js
const [queryClient] = useState(() => createQueryClient())
```
The function runs **only once**. With `useState(createQueryClient())` the client would be recreated on every render
(and then discarded). `useState` is used instead of a module constant because each test can create its own client.

### 9. Error boundary (class component)
An error during render, for example a lazy chunk that cannot be downloaded, unmounts the **whole** app and leaves a blank page.
`ErrorBoundary` catches it with `static getDerivedStateFromError` and shows a fallback. It is the only case where a class
component is still written: there is no equivalent Hook. It does not catch errors in event handlers or asynchronous code:
query errors are handled by TanStack Query (`isError`).
**Angular:** it is a global `ErrorHandler`, but with a scope limited to a subtree.

### 10. Testing with MSW and "contract" tests
- **MSW** intercepts `fetch` at the network level: the real `api` adapter is tested (URL, query string, `ProblemDetail` parsing) without
  mocking `fetch` by hand. With `onUnhandledRequest: 'error'` every unexpected request fails the test.
- `contract.test.js` runs the same calls on the `mock` and `api` adapters and compares the results: it guarantees that the mock
  respects the contract that the M4 backend will implement.
- In page tests, `vi.spyOn(monitorsApi, 'list').mockRejectedValueOnce(…)` simulates an error. Then it checks that
  "Try again" reloads the data.

### How to explain it in a demo (M2)
> "Components don't know where the data comes from: they call hooks like `useMonitors(params)`, which use TanStack Query
> on top of a service layer. An environment variable chooses between the mock adapter and the real API, and a contract test verifies that
> they behave the same way. Filters and pagination are in the URL, so a link reproduces the same view. Every list
> has distinct loading, error-with-retry and empty states."

### Open questions (answers)
- *When to use the URL instead of `useState`?* When the state must survive a refresh, be shareable or follow
  the history (§4).
- *Why TanStack Query and not `useEffect` + `fetch`?* For caching, cancellation, retry, polling and previous data while
  loading (§1–§2).

## M3 — Forms, mutations, dialogs and toasts

### 1. Controlled form
Every `<input>` has `value` and `onChange` wired to `useState`: React is the single source of truth. Client errors are **not** state:
they are computed on every render from `validateMonitor(values)` (derived state, nothing to synchronize). They are shown after `onBlur`
or on the first submit. **Angular:** it is the equivalent of a Reactive Form, but without `FormControl`/`Validators`: values and validators are
simply data and functions.

### 2. Callback props
`MonitorForm` doesn't know whether it is creating or editing: it receives `onSubmit(payload)` and `onCancel()`. The parent (`MonitorFormPage`)
decides what saving means. **Angular:** `@Output() EventEmitter`.

### 3. Immutability
`setValues((current) => ({ ...current, [field]: value }))` creates a new object; the existing one is never modified. This way React
detects the change and comparisons (e.g. `isDirty`) remain reliable.

### 4. Mutation and invalidation
`useMutation` runs POST/PATCH/DELETE. After success, the queries that show now-outdated data are invalidated
(`invalidateQueries`): TanStack Query reloads the visible ones. `mutateAsync` returns a Promise: the form awaits it in
`try/catch` and, if it fails, keeps the values and shows the server's `fieldErrors` (journey J5).

### 5. Context only where needed
`ToastProvider` is the app's only Context: any component can call `useToast()` without prop drilling. The value is
memoized (`useMemo`/`useCallback`) so that all consumers don't re-render. **Angular:** a `providedIn: 'root'` service.

### 6. Portal, focus and accessibility
`Modal` uses `createPortal` to escape the parent's DOM (so no `overflow`/`z-index` clips it). Focus is managed in a
`useEffect` (a system external to render): it moves into the dialog, stays trapped with Tab, and returns to the element that opened it.
`ConfirmDialog` gives focus to **Cancel**, so a careless Enter doesn't confirm a destructive action.

### 7. Errors isolated per section
The detail page's checks and incidents are two separate queries, each with its own loading/error/empty state: an error in one section does not
blank the whole page.

### How to explain it in a demo (M3)
> "The form is controlled: the state is in `useState` and the errors are derived from the same rules the mock backend uses.
> Saving is a mutation that invalidates the lists; if the server rejects it, the values stay and the error appears on the field. Archiving
> goes through an accessible dialog, and the outcome arrives as a toast."

### Open questions (answers)
- *Why not a form library?* To learn controlled components; with many forms it is worth evaluating one (D-022).
- *Why not `useBlocker`?* It requires a data router (D-024).

---

## M4 — Spring Boot backend (comparison with Angular/React)

The backend is not React, but the frontend will consume it in M5. Useful concepts (with the Angular/.NET parallel for those who know them):

- **Controller → Service → Repository** (like component → Angular service → HttpClient): the controller translates HTTP, the service holds the rules,
  the repository talks to the DB. DTOs (`record`) are the JSON contract; JPA entities never leave the API.
- **Dependency injection** in the constructor (as in Angular): `Clock` and `RandomGenerator` are beans, so tests can control them.
- **`@RestControllerAdvice`** = a single error `HttpInterceptor`: all exceptions become `ProblemDetail` (RFC 7807) with `fieldErrors`,
  which the frontend (M3) already maps onto the form fields.
- **Flyway** = versioned migrations; the frontend has a similar idea with the deterministic demo data.
- **Testcontainers** starts a real PostgreSQL for tests: more faithful than H2. In the frontend the equivalent is MSW (fake server) for tests.
- **Shared contract:** the same rules (`UNKNOWN` status after 3×interval, nearest-rank p95, validation messages) live both in
  `domain.js` and in Java; the tests of both document the same behavior.
## M5 and simplification — fetch with `useEffect`, Context and the "Run check" button

- **Why remove TanStack Query:** to learn the fundamentals it is better to see `useState` + `useEffect` + `fetch` without a cache. `useFetch` does three things:
  it stores the result in `useState`, starts the request in `useEffect` and cancels it with `AbortController` in the cleanup function.
- **Race condition:** if the arguments change while a request is in flight, the old response is ignored (`controller.signal.aborted`). It has a dedicated test.
- **Context:** `RefreshContext` is a shared counter; the Refresh button increments it and every `useFetch` has it among the effect's dependencies.
  Context and Provider go in separate files (`react-refresh` rule).
- **Derived state:** `isPending`, `isError`, `isUpdating` are computed on every render from the stored result, with no other `useState` to synchronize.
- **Writes:** `useAction` wraps an async function, keeps `isPending`/`isError` and rethrows the error; the page decides what to do (toast, navigate).
- **Vite and `.env.local`:** it is also read by tests. For this reason the tests force `VITE_DATA_SOURCE=mock` (D-034).
- **Stale data = UNKNOWN:** there is no scheduler, so after a while all monitors show as `UNKNOWN`; "Run simulated check" (`POST …/checks/simulate`) produces a new check.
- **Limitations:** no cache or retry; Refresh no longer shows a global spinner.
- Materials: [DEMO_SCRIPT.md](DEMO_SCRIPT.md) and [REACT_LEARNING_NOTES.md](REACT_LEARNING_NOTES.md).

## M6 — Quality

- End-to-end tests with Playwright: they simulate a real user in the browser (full create → check → edit → archive path).
- axe-core finds accessibility problems automatically: here, insufficient color contrast in the badges.
- Role-based selection (`getByRole`) is more robust and also tests accessibility; `exact: true` avoids ambiguity between similar titles.
- CI: GitHub Actions with frontend, e2e and backend jobs.

