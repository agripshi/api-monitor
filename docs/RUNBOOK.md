# Runbook

## Avvio

```powershell
podman compose up -d db                 # con Docker: docker compose up -d db
cd backend; $env:JAVA_HOME='C:\Program Files\Java\jdk-17.0.20.1'; .\mvnw.cmd spring-boot:run
cd frontend; npm install; npm run dev   # http://localhost:5173
```

Modalità API: `frontend/.env.local` con `VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080`.
Modalità mock: nessuna configurazione.

## Verifiche

| Cosa | Comando (cartella) |
|---|---|
| Lint | `npm run lint` (frontend) |
| Test unitari | `npx vitest run` (frontend) |
| Build | `npm run build` (frontend) |
| E2E + a11y | `npm run test:e2e` (frontend; usa Edge, build + preview su 5199, dati mock) |
| Test live contro il backend | `$env:VITE_API_BASE_URL='http://localhost:8080/api/v1'; npx vitest run src/services/api/liveApi.test.js` |
| Backend | `.\mvnw.cmd verify` (backend) |

## Problemi frequenti

| Sintomo | Causa / rimedio |
|---|---|
| Maven non scarica | Il progetto usa solo Maven Central (`backend/.mvn/maven.config`): controllare la connessione a repo.maven.apache.org |
| Test backend con Podman si bloccano | `$env:TESTCONTAINERS_RYUK_DISABLED='true'` |
| Dashboard "0 up / tutti unknown" | Nessuno scheduler: i check sono vecchi. Usare **Run simulated check** |
| "Outdated Optimize Dep" | Non avviare un secondo `vite dev`; per E2E si usa `vite preview` |
| Errori CORS | Usare il proxy Vite (`/api/v1`), non l'URL 8080 diretto |
| Porta 5432/8080 occupata | Fermare il processo che la usa (per PID) |

## Arresto

`podman compose down` (aggiungere `-v` per cancellare i dati del DB).
