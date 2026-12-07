# API Monitor — Quick guide for Copilot CLI

This package contains **specifications and instructions for Copilot**, not yet the implemented application. Copilot will create the detailed plan and start writing the code in the repository.

## 1. Package contents

| File/folder | What it is for |
|---|---|
| `API_MONITOR_MASTER_SPEC.md` | Complete specification: goals, UX, stack, data, API, M0–M7 plan, security and definition of done |
| `AGENTS.md` | Persistent repository instructions that Copilot reads automatically |
| `.github/agents/react-frontend.agent.md` | Specialized React / frontend agent |
| `.github/agents/spring-api.agent.md` | Specialized Spring Boot / backend agent |
| `.github/agents/quality-reviewer.agent.md` | Code review and quality control agent |
| `.github/skills/react-feature/SKILL.md` | Repeatable procedure for implementing a React feature |
| `.github/skills/api-contract/SKILL.md` | Procedure for keeping API, DTOs, mock and frontend consistent |
| `.github/skills/quality-gates/SKILL.md` | Checklist for testing, quality and demo preparation |
| `docs/COPILOT_FIRST_PROMPT.md` | Ready-to-paste text for Copilot CLI |

## 2. Local prerequisites

- A Node.js LTS supported by the current Vite, npm, Git.
- GitHub Copilot CLI installed, authenticated and enabled for your account or organization.
- Java JDK 17+, Docker Desktop/Engine and Docker Compose for the backend milestones.
- Check the commands: `node --version`, `npm --version`, `git --version`, `java -version`, `docker --version`, `copilot --version`.
- If Copilot CLI is not installed, the official procedure includes `npm install -g @github/copilot` (always check the official guide).

## 3. Extract the package, keeping the folder structure

### Windows (PowerShell)

If the ZIP file is in the current directory:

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

**Important:** start Copilot from the **`api-monitor/` root** so it can read `AGENTS.md`, the profiles in `.github/agents/` and the skills in `.github/skills/`. If you already have a repository, copy *the contents* of the `api-monitor/` folder into the root of the existing repository, taking care not to overwrite previous work. You can also choose a new, empty repository for this project.

## 4. First Copilot session: plan, then code

Inside Copilot CLI, use `/plan` (or switch to plan mode with Shift+Tab), then paste the prompt from `docs/COPILOT_FIRST_PROMPT.md`. Copilot will build a plan before making changes and may ask for your approval. **Approve the plan** and ask it to implement M0–M1. You can use the main agent to coordinate and the specialized agents when appropriate.

> The goal of the first session is a **React project that actually runs**, not one huge commit with the whole backend and frontend.

## 5. Subsequent sessions

```text
Read AGENTS.md, API_MONITOR_MASTER_SPEC.md and docs/IMPLEMENTATION_PLAN.md.
Resume from the first incomplete milestone. Implement the next small vertical slice,
run relevant tests and builds, update the plan and docs/LEARNING_LOG.md.
Do not skip checks or implement scope-expanding features.
```

To invoke an agent directly: in the CLI use `/agent` and select it. Skills are selected automatically based on their description; you can check availability with `/skills list` and reload them with `/skills reload` when needed. To check which instructions have been loaded: `/instructions`.

## 6. Milestones and company demonstration

- M0–M3: React frontend with simulated data, Hooks, routing, reusable components, CRUD and tests.
- M4: Spring Boot, PostgreSQL, REST API and computed demo data.
- M5: React connected to the real REST APIs, with the requests visible in the browser.
- M6: tests, documentation, CI and presentation for the annual goal.
- M7: optional, real HTTP monitoring **only with permissions and security checks**, never automatically.

**Meta React Basics** remains the external course still to be completed; the Coursera certificate is not generated or attested by the repository.

## 7. Official GitHub references

- Copilot CLI plan mode: https://docs.github.com/en/copilot/how-tos/copilot-cli/cli-best-practices
- Custom instructions: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-custom-instructions
- Custom agents: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/create-custom-agents-for-cli
- Agent skills: https://docs.github.com/en/copilot/how-tos/copilot-cli/customize-copilot/add-skills
