# API Monitor — Guida rapida per Copilot CLI

Questo pacchetto contiene **specifiche e istruzioni per Copilot**, non ancora l'applicazione implementata. Copilot creerà il piano dettagliato e inizierà a scrivere il codice nel repository.

## 1. Contenuto del pacchetto

| File/cartella | Per cosa serve |
|---|---|
| `API_MONITOR_MASTER_SPEC.md` | Specifiche complete: obiettivi, UX, stack, dati, API, piano M0–M7, sicurezza e definizione di completamento |
| `AGENTS.md` | Istruzioni persistenti del repository che Copilot legge automaticamente |
| `.github/agents/react-frontend.agent.md` | Agente specializzato React / frontend |
| `.github/agents/spring-api.agent.md` | Agente specializzato Spring Boot / backend |
| `.github/agents/quality-reviewer.agent.md` | Agente di code review e controllo qualità |
| `.github/skills/react-feature/SKILL.md` | Procedura ripetibile per implementare una feature React |
| `.github/skills/api-contract/SKILL.md` | Procedura per mantenere coerenti API, DTO, mock e frontend |
| `.github/skills/quality-gates/SKILL.md` | Checklist di test, qualità e preparazione demo |
| `docs/COPILOT_FIRST_PROMPT.md` | Testo pronto da incollare in Copilot CLI |

## 2. Prerequisiti locali

- Node.js LTS supportato dal Vite corrente, npm, Git.
- GitHub Copilot CLI installato, autenticato e abilitato dal tuo account o dalla tua organizzazione.
- Java JDK 17+, Docker Desktop/Engine e Docker Compose per i milestone backend.
- Verifica i comandi: `node --version`, `npm --version`, `git --version`, `java -version`, `docker --version`, `copilot --version`.
- Se Copilot CLI non è presente, la procedura ufficiale include `npm install -g @github/copilot` (verifica sempre la guida ufficiale).

## 3. Estrai il pacchetto, mantieni la struttura delle cartelle

### Windows (PowerShell)

Se il file ZIP è nella directory corrente:

```powershell
Expand-Archive -Path .\API_Monitor_Copilot_Starter.zip -DestinationPath . -Force
Set-Location .\api-monitor
Get-ChildItem -Force
copilot
```

### macOS / Linux / WSL (Bash)

```bash
unzip API_Monitor_Copilot_Starter.zip
cd api-monitor
ls -la
copilot
```

**Importante:** avvia Copilot dalla **root `api-monitor/`** così può leggere `AGENTS.md`, i profili in `.github/agents/` e le skill in `.github/skills/`. Se hai già un repository, copia *il contenuto* della cartella `api-monitor/` nella root del repository esistente, facendo attenzione a non sovrascrivere lavoro precedente. Puoi anche scegliere un repository nuovo e vuoto per questo progetto.

## 4. Prima sessione Copilot: piano, poi codice

Dentro Copilot CLI, usa `/plan` (o passa alla modalità plan con Shift+Tab), poi incolla il prompt in `docs/COPILOT_FIRST_PROMPT.md`. Copilot costruirà un piano prima delle modifiche e potrà richiedere la tua approvazione. **Approva il piano** e chiedi di implementare M0–M1. Puoi usare l'agente principale per coordinare e gli agenti specializzati quando opportuno.

> L'obiettivo della prima sessione è un **progetto React effettivamente avviabile**, non un unico enorme commit con tutto il backend e il frontend.

## 5. Sessioni successive

```text
Read AGENTS.md, API_MONITOR_MASTER_SPEC.md and docs/IMPLEMENTATION_PLAN.md.
Resume from the first incomplete milestone. Implement the next small vertical slice,
run relevant tests and builds, update the plan and docs/LEARNING_LOG.md.
Do not skip checks or implement scope-expanding features.
```

Per invocare direttamente un agente: nel CLI usa `/agent` e selezionalo. Le skill vengono selezionate automaticamente in base alla descrizione; puoi verificare la disponibilità con `/skills list` e ricaricarle con `/skills reload` quando necessario. Per controllare quali istruzioni sono state caricate: `/instructions`.

## 6. Milestone e dimostrazione aziendale

- M0–M3: frontend React con dati simulati, Hooks, routing, reusable components, CRUD e test.
- M4: Spring Boot, PostgreSQL, API REST e dati demo calcolati.
- M5: React collegato alle vere API REST, con le richieste visibili nel browser.
- M6: test, documentazione, CI e presentazione per l'annual goal.
- M7: opzionale, monitoraggio HTTP reale **solo con permessi e controlli di sicurezza**, mai automaticamente.

**Meta React Basics** resta il corso esterno da completare; il certificato Coursera non viene generato o attestato dal repository.

## 7. Riferimenti GitHub ufficiali

- Copilot CLI plan mode: https://docs.github.com/en/copilot/how-tos/copilot-cli/cli-best-practices
- Custom instructions: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions
- Custom agents: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli
- Agent skills: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
