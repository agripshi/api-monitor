# Ready-to-paste first prompt for GitHub Copilot CLI

Use the following text in **Copilot CLI Plan mode**, starting from the repository root:

---

I am building **API Monitor** for my company's annual React/full-stack development goal. I am an experienced Java/Spring Boot backend engineer but I am learning React from scratch, so **keep the code educational, modular, and production-minded without overengineering**.

1. Read `API_MONITOR_MASTER_SPEC.md` **in full**, `AGENTS.md`, all relevant `.github/agents/*.agent.md` and `.github/skills/*/SKILL.md` metadata, and inspect the existing repository. Treat the master spec as the source of truth.
2. **First produce** `docs/IMPLEMENTATION_PLAN.md` with milestones M0–M6 from the specification, task IDs, dependencies, priority, objective acceptance criteria, test commands, open questions/assumptions, and checkboxes. Plan small vertical slices and mark P2 work deferred. Do not assume files, runtimes, or services are installed. Identify the critical path to a full-stack demo.
3. Review the proposed plan with me in Plan mode. After I approve it, begin **M0 and then M1**. Create a runnable React + Vite **JavaScript/JSX** frontend with routing, accessible layout, UI primitives and a polished mock dashboard, plus the required project documentation. Do not start the Spring Boot backend until the frontend milestone checkpoint is met.
4. Use the `react-frontend` agent where helpful, and the `/react-feature` skill for the UI; use the `quality-reviewer` agent at the checkpoint. Create `docs/LEARNING_LOG.md` with explanations of components, JSX, props, Hooks, and parallels with Angular.
5. Run real lint/build/tests when the environment allows it; include exact commands/outcomes and blockers in your final report. Do not claim anything that you did not run.
6. Respect all guardrails: simulated monitoring must be visibly labeled; **no outbound checks to user-supplied URLs**, no unapproved external services, no secrets, no git push, no destructive commands.

At the end of this session provide: the actual file tree, implemented capabilities, commands to run React locally, passing/failing/not-run checks, and the next 3 concrete tasks. Do not attempt to implement the entire application in a single unreviewable pass.

---

After approving the plan, if Copilot does not automatically begin work, say:

> Implement M0 and M1 now, following the approved plan. Keep the React application runnable after each milestone; run lint/test/build, update `docs/IMPLEMENTATION_PLAN.md` and `docs/LEARNING_LOG.md`, then report what was verified.
