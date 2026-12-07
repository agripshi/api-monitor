# Runbook

## Startup

```powershell
podman compose up -d db                 # with Docker: docker compose up -d db
cd backend; $env:JAVA_HOME='C:\Program Files\Java\jdk-17.0.20.1'; .\mvnw.cmd spring-boot:run
cd frontend; npm install; npm run dev   # http://localhost:5173
```

API mode: `frontend/.env.local` with `VITE_DATA_SOURCE=api`, `VITE_API_BASE_URL=/api/v1`, `API_PROXY_TARGET=http://localhost:8080`.
Mock mode: no configuration.

## Checks

| What | Command (folder) |
|---|---|
| Lint | `npm run lint` (frontend) |
| Unit tests | `npx vitest run` (frontend) |
| Build | `npm run build` (frontend) |
| E2E + a11y | `npm run test:e2e` (frontend; uses Edge, build + preview on 5199, mock data) |
| Live test against the backend | `$env:VITE_API_BASE_URL='http://localhost:8080/api/v1'; npx vitest run src/services/api/liveApi.test.js` |
| Backend | `.\mvnw.cmd verify` (backend) |

## Common problems

| Symptom | Cause / fix |
|---|---|
| Maven does not download | The project uses Maven Central only (`backend/.mvn/maven.config`): check the connection to repo.maven.apache.org |
| Backend tests hang with Podman | `$env:TESTCONTAINERS_RYUK_DISABLED='true'` |
| Dashboard "0 up / all unknown" | No scheduler: the checks are old. Use **Run simulated check** |
| "Outdated Optimize Dep" | Do not start a second `vite dev`; E2E uses `vite preview` |
| CORS errors | Use the Vite proxy (`/api/v1`), not the direct 8080 URL |
| Port 5432/8080 in use | Stop the process using it (by PID) |

## Shutdown

`podman compose down` (add `-v` to delete the DB data).
