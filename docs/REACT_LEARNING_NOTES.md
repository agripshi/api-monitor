# React Learning Notes (repository examples)

Paths are relative to `frontend/src/`. Each section: concept → where to see it → why it is done this way.

## 1. JSX and components
- `components/ui/StatusBadge.jsx`, `features/dashboard/components/KpiCard.jsx`: functions that return JSX.
- A component = a function with a capitalized name; JSX describes the UI based on the data received.
- Styles are CSS Modules (`*.module.css`): classes are local to the component.

## 2. Props
- `KpiCard({ label, value, hint, tone = 'neutral' })` receives data from the parent, with a default value for `tone`.
- `components/ui/Button.jsx` uses `children`, `isLoading`, `disabled` and forwards `...rest` to the `<button>`.
- Rule: props are **read**, not modified. The parent owns the state (e.g. `DashboardPage` → `KpiGrid`).

## 3. Lists with `.map()` and `key`
- `MonitorDetailPage.jsx`: the `details` array (label/value pairs) is turned into rows with `details.map(...)`.
- `key` must be stable and unique (here the term text or the data's `id`), never the index if the list can change.

## 4. `useState`
- `MonitorDetailPage.jsx`: `confirmingArchive` decides whether to show the confirmation dialog.
- `components/MonitorForm.jsx`: `values` holds all the form fields.
- Functional update: `setValues((current) => ({ ...current, [field]: value }))` so the other fields are not lost.
- **Derived** state: validation errors are not in state; they are computed on every render from `values` (`validateMonitor`).

## 5. Events and controlled forms
- `MonitorForm.jsx`: each input has `value` (from `values`) and `onChange` (which calls `setField`): React is the single source of truth.
- `onSubmit` with `event.preventDefault()`, `onBlur` to show errors only after the user has touched the field.

## 6. `useEffect` and fetch
- `hooks/useFetch.js`: after render it starts the request; the **cleanup function** (`controller.abort()`) cancels it if the component disappears or the arguments change.
  This prevents an old response from overwriting a more recent one (tested in `useFetch.test.jsx`).
- `hooks/useDocumentTitle.js`: a legitimate `useEffect`, because `document.title` is outside React.
- `services/api/apiClient.js`: the only place that calls `fetch`; it turns HTTP errors (ProblemDetail) into `ApiError`.
- Rule of thumb: `useEffect` is for **synchronizing with the outside world** (network, DOM, timers), not for computing values to display.

## 7. Custom hooks
- `useFetch` (read) and `useAction` (write) encapsulate `useState` + `useEffect`. The wrappers `useMonitors`, `useIncidents`, `useDashboardSummary` use them with the right function.
- A hook is a function whose name starts with `use` and that can call other hooks, **only at the top level** of the component.

## 8. Context
- `hooks/refreshContext.js` + `RefreshProvider.jsx`: a shared counter. The Refresh button increments it and `useFetch` reads it, so every request on the page restarts, without passing props through `Header`/`Page`.
- `components/ui/toastContext.js` + `ToastProvider.jsx`: same pattern for toast messages. Context and Provider live in separate files (react-refresh rule).

## 9. Routing
- `app/AppRoutes.jsx`: declarative routes with `AppShell` as the layout and `<Outlet />`.
- `useParams()` reads `:monitorId`; `useNavigate()` changes page; `useSearchParams()` keeps filters and range in the URL (they can be shared and survive a reload).

## 10. Conditional rendering
- Each page handles the states: loading (`LoadingState`/`Skeleton`), error (`ErrorState`), empty (`EmptyState`), data. See `DashboardPage.jsx` (`DashboardBody`) and `MonitorLoader.jsx`.
- With stale data and a failed reload: `StaleDataAlert` shows a warning without hiding the data.

## 11. Testing
- React Testing Library: test what the user sees (`getByRole`, `findByText`), not the implementation. Examples: `MonitorRunCheck.test.jsx`, `MonitorFormFlows.test.jsx`.
- Tests always use the **mock** (`vite.config.js` → `test.env`), so they do not depend on the backend.

## What is NOT here (on purpose)
TanStack Query/cache, Redux, reducers, `useMemo`/`useCallback` everywhere, polling and WebSockets. These are later topics; the decision is in `DECISIONS.md` (D-036).
