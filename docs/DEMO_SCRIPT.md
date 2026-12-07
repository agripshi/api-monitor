# Demo (circa 5 minuti)

> I dati sono **simulati** e la UI lo dichiara (badge "Demo data — simulated checks"). Nessuna richiesta parte mai verso i `targetUrl`:
> il pulsante "Run simulated check" **non** esegue un controllo HTTP reale.

## Preparazione (prima della demo)

```powershell
podman compose up -d db                                   # PostgreSQL (dalla radice del repo)
cd backend; .\mvnw.cmd spring-boot:run                    # http://localhost:8080 (JAVA_HOME = JDK 17)
cd frontend                                               # in un altro terminale
# frontend/.env.local: VITE_DATA_SOURCE=api, VITE_API_BASE_URL=/api/v1, API_PROXY_TARGET=http://localhost:8080
npm run dev                                               # http://localhost:5173
```

Aprire DevTools → Network → filtro "Fetch/XHR". Senza backend: togliere `VITE_DATA_SOURCE` da `.env.local` per usare il mock (tutto funziona uguale, tranne i dati che si perdono al reload).

## Scaletta

| Min | Schermata | Cosa mostrare | Concetto React da citare |
|---|---|---|---|
| 0:00 | Dashboard | KPI, grafico, stato servizi, incidenti recenti. In Network: `GET /api/v1/dashboard/summary`. | Componenti e **props** (`KpiCard`), `.map()` per le liste |
| 0:45 | Dashboard | Cambio range 24h → 7d: l'URL cambia (`?range=7d`) e i dati restano visibili mentre ricaricano. Poi **Refresh** nell'header. | `useSearchParams`, `useEffect` in `useFetch`, **Context** per il Refresh |
| 1:30 | Monitors | Filtri (ricerca, stato, enabled) e paginazione: sono nell'URL, quindi condivisibili. | Stato nell'URL, eventi `onChange` |
| 2:15 | Monitor Detail | Configurazione, stato, ultimo check. Se è `UNKNOWN` non è un errore: i dati demo sono vecchi e non c'è scheduler. | Route dinamica `useParams`, rendering condizionale |
| 2:45 | **Run simulated check** | Click: il pulsante mostra `Running…`, poi toast con l'esito; compare un nuovo check in tabella e il grafico si aggiorna. In Network: `POST …/checks/simulate`. | `useState` (`useAction`), async/await, `refresh()` |
| 3:30 | Check history + incidenti | Tabella dei check (con `SIMULATED`), grafico, incidenti collegati. Se il check è DOWN si apre un incidente. | Lazy loading del grafico (`lazy`/`Suspense`) |
| 4:00 | Create / Edit | Creare un monitor con un nome volutamente troppo corto: errore di validazione. Correggere, salvare, aprire il dettaglio, **Edit**, cambiare il nome. | **Form controllato** (`values` + `setField`), validazione derivata |
| 4:45 | Reload | F5: i dati restano (backend). Archiviare il monitor creato: sparisce dalla lista. | Dati lato server vs stato del componente |

## Domande probabili

- **I check sono reali?** No. Sono generati dal backend (`CheckSimulator`) e marcati `SIMULATED`; `targetUrl` è solo un'etichetta.
- **Perché non c'è polling?** Per semplicità: si usa Refresh. Uno scheduler è fuori dall'ambito (vedi limiti nel README).
- **Dove sono i test?** `npm run lint`, `npx vitest run` (frontend, 178 test) e `.\mvnw.cmd verify` (backend, 19 test con Testcontainers).
