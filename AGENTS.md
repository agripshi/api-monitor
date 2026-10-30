# Agent Instructions — API Monitor

## Source of truth

Read `API_MONITOR_MASTER_SPEC.md` first; it defines scope, safety restrictions, API schema, architecture, milestones, and acceptance criteria. Read `docs/IMPLEMENTATION_PLAN.md` if it exists. **Never claim that unimplemented features, tests or live monitoring work.**

## Objective

Deliver a React-first, JavaScript + JSX, Vite app integrated with Spring Boot + PostgreSQL for a learner's annual full-stack performance goal. Preserve the learning value: explain React components, props, Hooks and server state when implementing them. Use incremental, runnable vertical slices.

## Work procedure

1. Inspect existing files and available tools. Do not overwrite existing work.
2. Plan in `docs/IMPLEMENTATION_PLAN.md` before large edits. Keep milestone and task statuses current.
3. Implement the **first incomplete item**, with a small testable slice. Prioritize M0–M1 frontend before building backend.
4. Run available lint, tests and builds; clearly distinguish pass, fail and not-run.
5. Update API docs, decision log, learning log and plan when contracts/behavior change.
6. Summarize what changed, checks run, known limitations, and next step.

## Non-negotiable conventions

- `frontend/` is React JavaScript/JSX, not TypeScript; Vite, function components, Hooks, React Router, TanStack Query, reusable components; choose simple CSS/CSS Modules.
- `backend/` is Java Spring Boot with REST DTOs, validation, PostgreSQL and Flyway; keep API contracts consistent with frontend and docs.
- Use shared status names `UP`, `DEGRADED`, `DOWN`, `UNKNOWN` and one error format; ISO UTC timestamps and UUID IDs.
- Do not copy query response data into React local state without a reason; use local state for UI interactions and URL parameters for filters when appropriate.
- Keep all demo/simulated data visibly labeled; **never fetch arbitrary user-provided URLs**. Real checks are disabled by default and are P2 only after explicit approval and SSRF controls.
- Avoid credentials, destructive commands, external publication, paid services or git pushes without permission.
- Prefer accessible semantic markup, responsive layouts, and meaningful tests to placeholder-only scaffolding.

## Specialized workflows

- React feature implementation: `.github/skills/react-feature/SKILL.md` and optionally `.github/agents/react-frontend.agent.md`.
- API contract / backend changes: `.github/skills/api-contract/SKILL.md` and optionally `.github/agents/spring-api.agent.md`.
- Validation and review: `.github/skills/quality-gates/SKILL.md` and optionally `.github/agents/quality-reviewer.agent.md`.

## Local implementation checkpoints

After every milestone, leave the repository runnable (or explain the exact environmental blocker). Report commands and outcomes, not assumptions. Once M0 is implemented, start M1; continue subsequent milestones only after the prior milestone's acceptance criteria are satisfied.
