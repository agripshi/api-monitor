# API Contract — v1

> **Fonte di verità:** `API_MONITOR_MASTER_SPEC.md` §5 (dominio) e §6 (contratto).
> Questo documento la rende operativa e aggiunge i **chiarimenti** (sezione 7) necessari
> per implementare in modo identico il mock adapter frontend e il backend Spring Boot.
> Regola di allineamento (spec §6.7): se cambia un campo, aggiornare **insieme** questo file,
> il mock adapter, i DTO backend, i test e la documentazione.

| Versione | Data | Stato | Note |
|---|---|---|---|
| 1.0 | M0/M1 | Bozza approvata per il mock | Regole implementate in `frontend/src/services/mock/domain.js` |

---

## 1. Convenzioni generali

| Aspetto | Regola |
|---|---|
| Base path | `/api/v1` (versionato; in sviluppo il frontend chiama `/api/v1` e Vite fa da proxy verso il backend) |
| Content type | `application/json`; errori `application/problem+json` |
| Timestamp | ISO-8601 UTC con suffisso `Z` (es. `2026-10-30T12:00:00Z`) |
| ID | UUID stringa, generati dal server |
| Paginazione | `page` zero-based, `size` default 10, max 100 |
| Ordinamento | check e incidenti dal più recente; tie-break stabile per `id` crescente |
| Valori assenti | `null` (mai `0` al posto di un dato mancante). La UI mostra `N/A` |
| Modalità dati | `dataMode: "SIMULATED"` nelle risposte aggregate; la UI deve sempre etichettare i dati simulati |
| Sicurezza | Nessuna richiesta HTTP in uscita verso `targetUrl` nel MVP. Nessun endpoint `POST /probe?url=` |

## 2. Enumerazioni

| Enum | Valori | Note |
|---|---|---|
| `MonitorStatus` (derivato) | `UP`, `DEGRADED`, `DOWN`, `UNKNOWN` | `UNKNOWN` solo come stato corrente (mai salvato su un check) |
| `CheckStatus` | `UP`, `DEGRADED`, `DOWN` | |
| `MonitorMode` | `SIMULATED` | `HTTP_ALLOWLISTED` rinviato a M7 |
| `CheckSource` | `SIMULATED`, `HTTP` | MVP: solo `SIMULATED` |
| `ErrorCode` | `TIMEOUT`, `NETWORK_ERROR`, `HTTP_ERROR`, `NOT_ALLOWED`, `INTERNAL_ERROR` | |
| `IncidentSeverity` | `WARNING`, `CRITICAL` | |
| `IncidentStatus` (derivato) | `OPEN`, `RESOLVED` | `OPEN` ⇔ `resolvedAt == null` |
| `Range` | `24h`, `7d` | |

## 3. DTO

### 3.1 `MonitorDto`

| Campo | Tipo | Regole |
|---|---|---|
| `id` | UUID | immutabile |
| `name` | string | obbligatorio, trim, 3–100 caratteri |
| `description` | string \| null | max 500 |
| `targetUrl` | string | URL assoluto **HTTPS**, max 2048; solo metadato di visualizzazione |
| `mode` | `MonitorMode` | MVP: solo `SIMULATED` |
| `enabled` | boolean | default `true` |
| `degradedThresholdMs` | integer | 100–10000, default 800 |
| `timeoutMs` | integer | 500–15000, default 3000, `>= degradedThresholdMs` |
| `intervalSeconds` | integer | uno tra 60, 300, 600, 900; default 300 |
| `createdAt`, `updatedAt` | timestamp | gestiti dal server |
| `currentStatus` | `MonitorStatus` | **derivato**, mai salvato |
| `lastCheckedAt` | timestamp \| null | derivato |
| `lastResponseTimeMs` | integer \| null | derivato; `null` se l'ultimo check non ha latenza (es. timeout) |

`archivedAt` è un campo di persistenza (soft delete): i monitor archiviati non compaiono nelle liste e
`GET /monitors/{id}` risponde `404`.

### 3.2 `CheckResultDto`

| Campo | Tipo | Regole |
|---|---|---|
| `id` | UUID | |
| `monitorId` | UUID | monitor esistente e non archiviato |
| `checkedAt` | timestamp | |
| `status` | `CheckStatus` | |
| `responseTimeMs` | integer \| null | ≥ 0; `null` su timeout / nessuna risposta |
| `httpStatusCode` | integer \| null | 100–599 |
| `errorCode` | `ErrorCode` \| null | |
| `source` | `CheckSource` | |

### 3.3 `IncidentDto`

| Campo | Tipo | Note |
|---|---|---|
| `id`, `monitorId` | UUID | |
| `monitorName` | string | denormalizzato per la UI |
| `title` | string | es. `Health check failed` |
| `severity` | `IncidentSeverity` | |
| `status` | `IncidentStatus` | derivato da `resolvedAt` |
| `openedAt` | timestamp | |
| `resolvedAt` | timestamp \| null | |
| `cause` | string \| null | riepilogo tecnico sanificato; **omesso** in `recentIncidents` della dashboard |

### 3.4 `DashboardSummaryDto`

```json
{
  "range": "24h",
  "generatedAt": "2026-10-30T12:00:00Z",
  "dataMode": "SIMULATED",
  "kpis": {
    "totalMonitors": 6,
    "upCount": 3,
    "degradedCount": 1,
    "downCount": 1,
    "unknownCount": 1,
    "availabilityPercent": 96.5,
    "errorRatePercent": 3.5,
    "avgResponseTimeMs": 312.8,
    "p95ResponseTimeMs": 778
  },
  "trend": [
    { "timestamp": "2026-10-30T11:00:00Z", "avgResponseTimeMs": 210.4, "p95ResponseTimeMs": 415, "checkCount": 61, "downCount": 1 }
  ],
  "recentIncidents": [
    { "id": "…", "monitorId": "…", "monitorName": "Orders API", "title": "Health check failed",
      "severity": "CRITICAL", "status": "OPEN", "openedAt": "2026-10-30T09:30:00Z", "resolvedAt": null }
  ]
}
```

I valori sono **illustrativi**. I test devono verificare la coerenza interna di un unico dataset
(es. `up + degraded + down + unknown == totalMonitors`), non valori letterali.

### 3.5 `Page<T>`

```json
{ "items": [], "page": 0, "size": 10, "totalElements": 0, "totalPages": 0 }
```

### 3.6 `ProblemDetail` (errori)

```json
{
  "type": "about:blank",
  "title": "Validation failed",
  "status": 400,
  "detail": "The submitted monitor data is invalid.",
  "instance": "/api/v1/monitors",
  "fieldErrors": { "name": "Name must contain between 3 and 100 characters." }
}
```

Mai stack trace, SQL, nomi di tabelle o segreti nelle risposte.

## 4. Endpoint

| Metodo | Path | Query / body | Risposta | Codici |
|---|---|---|---|---|
| `GET` | `/health` | — | stato di prontezza (senza segreti) | 200 / 503 |
| `GET` | `/dashboard/summary` | `range=24h\|7d` (default `24h`) | `DashboardSummaryDto` | 200 / 400 |
| `GET` | `/monitors` | `page`, `size`, `search`, `status`, `enabled` | `Page<MonitorDto>` | 200 / 400 |
| `POST` | `/monitors` | `MonitorCreateRequest` | `MonitorDto` + header `Location` | 201 / 400 / 422 |
| `GET` | `/monitors/{id}` | — | `MonitorDto` | 200 / 404 |
| `PATCH` | `/monitors/{id}` | `MonitorPatchRequest` | `MonitorDto` | 200 / 400 / 404 / 422 |
| `DELETE` | `/monitors/{id}` | — | archiviazione (soft delete) | 204 / 404 |
| `GET` | `/monitors/{id}/checks` | `range=24h\|7d`, `limit` (default 100) | `CheckResultDto[]` | 200 / 400 / 404 |
| `POST` | `/monitors/{id}/checks/simulate` | — (P1, opzionale) | `CheckResultDto` | 201 / 400 / 404 / 409 |
| `GET` | `/incidents` | `page`, `size`, `status=OPEN\|RESOLVED`, `monitorId`, `sort=openedAt,desc\|openedAt,asc` (default `openedAt,desc`) | `Page<IncidentDto>` | 200 / 400 |

- **`MonitorCreateRequest`**: `name`, `description`, `targetUrl`, `mode`, `enabled`, `degradedThresholdMs`,
  `timeoutMs`, `intervalSeconds`. Qualsiasi `mode != SIMULATED` → `422`.
- **`MonitorPatchRequest`**: solo `name`, `description`, `targetUrl`, `enabled`, `degradedThresholdMs`,
  `timeoutMs`, `intervalSeconds`. I campi sconosciuti vengono rifiutati (`400`) se praticabile.
- `sort` usa una allowlist esplicita: oggi solo `openedAt,desc|asc` su `/incidents` (vedi C9); valori fuori allowlist → `400`.
- **`400` o `422`?** `400` per input malformato o parametri non validi (JSON non leggibile, `range=1y`,
  vincoli di campo violati); `422` per richieste ben formate ma non consentite dalle regole di
  business (es. `mode=HTTP_ALLOWLISTED`).

## 5. Regole di dominio

1. **Classificazione di un check:** risposta 2xx con latenza `<= degradedThresholdMs` → `UP`; 2xx con latenza
   `> degradedThresholdMs` → `DEGRADED`; non-2xx, errore di trasporto o timeout → `DOWN`.
   I redirect non vengono seguiti.
2. **Stato corrente:** è lo stato dell'ultimo check. Diventa `UNKNOWN` se il monitor non ha check o se l'ultimo
   check è più vecchio di `3 × intervalSeconds` (regola di staleness, vale solo per lo stato corrente).
3. **Incidenti:** se ne apre uno nella transizione non-DOWN → DOWN; i DOWN consecutivi restano sullo stesso
   incidente; il primo UP/DEGRADED successivo lo risolve (`resolvedAt = checkedAt`). Non può esistere più di un
   incidente aperto per monitor. `UNKNOWN` dovuto a staleness non apre né risolve incidenti.
4. **Finestra temporale:** l'intervallo è `[now − durata, now)`, con limite inferiore incluso e superiore
   escluso, e `now` corrisponde a `generatedAt`.
5. **KPI**
   - `totalMonitors` conta i monitor **attivi**, cioè abilitati e non archiviati. `up/degraded/down/unknownCount`
     ne sono una partizione.
   - `availabilityPercent = (UP + DEGRADED) / (UP + DEGRADED + DOWN) × 100`. Vale `null` se non ci sono check.
     È una **stima basata sui check**, non uno SLA di uptime continuo.
   - `errorRatePercent = DOWN / tutti i check × 100`, `null` se non ci sono check.
   - `avgResponseTimeMs` e `p95ResponseTimeMs` si calcolano solo sui check UP/DEGRADED con latenza non nulla
     (`null` se non ce ne sono).
   - **P95 nearest-rank:** `sorted[ceil(0.95 × N) − 1]`, deterministico.
   - Le percentuali e le medie vengono arrotondate a **1 decimale**.
6. **Trend:** bucket UTC orari per `24h` e giornalieri per `7d`. Ogni punto contiene `timestamp` (inizio del
   bucket), `avgResponseTimeMs`, `p95ResponseTimeMs`, `checkCount` e `downCount`. Un bucket senza check
   riusciti ha latenza `null`: il grafico mostra un buco, non uno zero.

## 6. Esempio di errore di validazione

`POST /api/v1/monitors` con `{"name":"ab", "targetUrl":"http://x", "mode":"SIMULATED"}` → `400`:

```json
{
  "type": "about:blank",
  "title": "Validation failed",
  "status": 400,
  "detail": "The submitted monitor data is invalid.",
  "instance": "/api/v1/monitors",
  "fieldErrors": {
    "name": "Name must contain between 3 and 100 characters.",
    "targetUrl": "Target URL must be an absolute HTTPS URL."
  }
}
```

## 7. Chiarimenti (decisioni M1, da rispettare anche nel backend M4)

| ID | Chiarimento | Motivazione |
|---|---|---|
| C1 | Gli aggregati della dashboard (KPI, trend, `recentIncidents`) considerano **solo i monitor attivi** e i loro check. | La spec definisce `totalMonitors` sui monitor attivi; includere nei KPI i check dei monitor in pausa renderebbe i numeri incoerenti fra loro. |
| C2 | I bucket del trend partono da `floor((now − durata) / bucket) × bucket` e arrivano fino a `now` escluso. Se `now` non coincide con un confine di bucket, con `24h` si ottengono **25** bucket (primo e ultimo parziali); con `7d` se ne ottengono **8**. | I confini UTC restano stabili e nessun check viene perso. |
| C3 | `recentIncidents` include gli incidenti **aperti** e quelli **risolti dopo l'inizio del range**, ordinati per `openedAt` decrescente (tie-break per `id`), al massimo **5**, senza il campo `cause`. | Il riepilogo resta compatto; i dettagli sono nella pagina Incidents. |
| C4 | Severità: `WARNING` per i check DOWN con `HTTP_ERROR` e codice 4xx; `CRITICAL` in tutti gli altri casi (timeout, 5xx, errori di rete). Il valore viene fissato all'apertura dell'incidente. | Regola semplice e deterministica. |
| C5 | Il `title` dell'incidente è `Health check failed`. Il `cause` descrive il primo check DOWN, ad esempio `Simulated timeout after 3000 ms` o `Simulated HTTP 503 response`. | Il testo non contiene dati sensibili e dichiara esplicitamente che il dato è simulato. |
| C6 | I monitor disabilitati compaiono in `GET /monitors` (marcati come in pausa) ma restano fuori dai KPI. Il loro `currentStatus` segue comunque la regola di staleness, quindi di solito vale `UNKNOWN`. | La lista mostra tutti i monitor non archiviati. |
| C7 | La percentuale di `errorRatePercent` ha come denominatore tutti i check del range (UP + DEGRADED + DOWN), cioè lo stesso di `availabilityPercent`, quindi la loro somma è sempre ≈ 100. | Garantisce coerenza interna verificabile nei test. |
| C8 | `GET /monitors`: `search` (spazi iniziali/finali rimossi) cerca, senza distinguere maiuscole/minuscole, in `name` e `targetUrl`; `status` filtra su `currentStatus`; `enabled` su `true\|false`. La lista è ordinata per `name` (tie-break per `id`). | Ordinamento stabile, quindi la paginazione è deterministica. |
| C9 | `GET /incidents`: ordinamento `openedAt` nella direzione richiesta, tie-break per `id` crescente in entrambe le direzioni. | Pagine stabili anche con incidenti aperti nello stesso istante. |
| C10 | Parametri non validi (`page < 0`, `size` fuori da 1–100, enum sconosciuti, `sort` fuori allowlist, `range` non valido) → `400` `ProblemDetail` con titolo `Invalid request parameters`. Una pagina oltre l'ultima non è un errore: `200` con `items` vuoto e `totalElements` reale. | Il frontend può offrire "Go to first page" invece di un errore. |
| C11 | `GET /monitors/{id}/checks`: ordinati dal più recente (`checkedAt` decrescente, tie-break `id`); `range` default `24h`; `limit` default 100, massimo 500, fuori range → `400`. Un monitor archiviato risponde `404` (anche per `PATCH`/`DELETE`/checks). | Il grafico dettaglio legge l'array nell'ordine ricevuto e lo inverte. |
| C12 | `DELETE /monitors/{id}` è un soft delete (`archivedAt`): il monitor sparisce da lista e dettaglio, ma i suoi **incidenti restano nello storico**. Il link al monitor di un incidente archiviato porta a un 404. | Lo storico non si perde; un'archiviazione non è distruttiva. |
| C13 | `POST`/`PATCH` rifiutano i campi sconosciuti (`400` con `fieldErrors[campo] = "This field is not supported."`); `PATCH` rifiuta anche `mode`; `POST` con `mode != SIMULATED` → `422`. La validazione §3.1 è rieseguita sul risultato **fuso** (es. `timeoutMs >= degradedThresholdMs` anche se si modifica un solo campo). | Il client non è mai l'unica difesa; stesso comportamento in mock e backend. |

## 8. Stato di implementazione

| Elemento | Mock frontend | Backend |
|---|---|---|
| Regole di dominio §5 + chiarimenti §7 | ✅ M1: `services/mock/domain.js`, coperto da test unitari | ✅ M4: `StatusRules`, `CheckMetrics`, `IncidentRules` |
| `GET /dashboard/summary` | ✅ M2: `mockAdapter.dashboard.getSummary` (asincrono, latenza ed errori simulabili) | ✅ M4: `DashboardController` |
| `GET /monitors` (paginata, filtri C8), `GET /monitors/{id}` | ✅ M2: `mockAdapter.monitors` | ✅ M4: `MonitorController` |
| `GET /incidents` (paginata, filtri, `sort` C9) | ✅ M2: `mockAdapter.incidents` | ✅ M4: `IncidentController` |
| Service layer asincrono + adapter `mock`/`api` (contract test con MSW, `services/contract.test.js`) | ✅ M2 | adapter `api` verificato end-to-end in M5 |
| `POST/PATCH/DELETE /monitors`, `GET /monitors/{id}/checks` (C11–C13) | ✅ M3: `mockAdapter.monitors` + `services/mock/monitorMutations.js` | ✅ M4: `MonitorController`, `CheckController` |
| `POST /monitors/{id}/checks/simulate` (P1) | ⏳ rinviato (vedi D-026) | ✅ M4: `CheckController` (409 se disabilitato) |
