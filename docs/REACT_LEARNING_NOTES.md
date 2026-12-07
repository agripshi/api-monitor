# Note di apprendimento React (esempi del repository)

Percorsi relativi a `frontend/src/`. Ogni sezione: concetto → dove vederlo → perché è fatto così.

## 1. JSX e componenti
- `components/ui/StatusBadge.jsx`, `features/dashboard/components/KpiCard.jsx`: funzioni che restituiscono JSX.
- Un componente = una funzione con nome maiuscolo; il JSX descrive la UI in base ai dati ricevuti.
- Gli stili sono CSS Modules (`*.module.css`): le classi sono locali al componente.

## 2. Props
- `KpiCard({ label, value, hint, tone = 'neutral' })` riceve i dati dal padre, con un valore di default per `tone`.
- `components/ui/Button.jsx` usa `children`, `isLoading`, `disabled` e inoltra `...rest` al `<button>`.
- Regola: le props si **leggono**, non si modificano. Chi possiede lo stato è il padre (es. `DashboardPage` → `KpiGrid`).

## 3. Liste con `.map()` e `key`
- `MonitorDetailPage.jsx`: l'array `details` (coppie etichetta/valore) è trasformato in righe con `details.map(...)`.
- `key` deve essere stabile e unica (qui il testo del termine o l'`id` del dato), mai l'indice se la lista può cambiare.

## 4. `useState`
- `MonitorDetailPage.jsx`: `confirmingArchive` decide se mostrare il dialog di conferma.
- `components/MonitorForm.jsx`: `values` contiene tutti i campi del form.
- Aggiornamento con funzione: `setValues((current) => ({ ...current, [field]: value }))` per non perdere gli altri campi.
- Stato **derivato**: gli errori di validazione non sono nello stato, si calcolano a ogni render da `values` (`validateMonitor`).

## 5. Eventi e form controllati
- `MonitorForm.jsx`: ogni input ha `value` (da `values`) e `onChange` (che chiama `setField`): React è l'unica fonte di verità.
- `onSubmit` con `event.preventDefault()`, `onBlur` per mostrare gli errori solo dopo che l'utente ha toccato il campo.

## 6. `useEffect` e fetch
- `hooks/useFetch.js`: dopo il render avvia la richiesta; la **funzione di cleanup** (`controller.abort()`) la annulla se il componente sparisce o gli argomenti cambiano.
  Evita che una risposta vecchia sovrascriva una più recente (testato in `useFetch.test.jsx`).
- `hooks/useDocumentTitle.js`: un `useEffect` legittimo, perché `document.title` è fuori da React.
- `services/api/apiClient.js`: l'unico punto che chiama `fetch`; trasforma gli errori HTTP (ProblemDetail) in `ApiError`.
- Regola pratica: `useEffect` serve a **sincronizzare con il mondo esterno** (rete, DOM, timer), non a calcolare valori da mostrare.

## 7. Hook personalizzati
- `useFetch` (lettura) e `useAction` (scrittura) incapsulano `useState` + `useEffect`. I wrapper `useMonitors`, `useIncidents`, `useDashboardSummary` li usano con la funzione giusta.
- Un hook è una funzione che inizia per `use` e che può chiamare altri hook, **solo al livello superiore** del componente.

## 8. Context
- `hooks/refreshContext.js` + `RefreshProvider.jsx`: un contatore condiviso. Il pulsante Refresh lo incrementa e `useFetch` lo legge, quindi ogni richiesta sulla pagina riparte, senza passare props attraverso `Header`/`Page`.
- `components/ui/toastContext.js` + `ToastProvider.jsx`: stesso schema per i messaggi toast. Context e Provider stanno in file separati (regola react-refresh).

## 9. Routing
- `app/AppRoutes.jsx`: route dichiarative con `AppShell` come layout e `<Outlet />`.
- `useParams()` legge `:monitorId`; `useNavigate()` cambia pagina; `useSearchParams()` tiene filtri e range nell'URL (si possono condividere e sopravvivono al reload).

## 10. Rendering condizionale
- Ogni pagina gestisce gli stati: caricamento (`LoadingState`/`Skeleton`), errore (`ErrorState`), vuoto (`EmptyState`), dati. Vedi `DashboardPage.jsx` (`DashboardBody`) e `MonitorLoader.jsx`.
- Con dati vecchi e un reload fallito: `StaleDataAlert` mostra un avviso senza nascondere i dati.

## 11. Test
- React Testing Library: si testa ciò che vede l'utente (`getByRole`, `findByText`), non l'implementazione. Esempi: `MonitorRunCheck.test.jsx`, `MonitorFormFlows.test.jsx`.
- I test usano sempre il **mock** (`vite.config.js` → `test.env`), quindi non dipendono dal backend.

## Cosa NON c'è (di proposito)
TanStack Query/cache, Redux, reducer, `useMemo`/`useCallback` ovunque, polling e WebSocket. Sono argomenti successivi; la scelta è in `DECISIONS.md` (D-036).
