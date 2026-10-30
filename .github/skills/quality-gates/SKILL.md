---
name: quality-gates
description: Use before completing API Monitor milestones, preparing demos, reviewing PRs, releasing changes, or reporting feature completion; check builds, tests, security and documentation evidence.
---

# Quality Gate and Demo Readiness

1. Inspect diffs and milestone acceptance criteria, not just the author's summary.
2. Validate functionality in **both mock and API modes** whenever the backend is available; explicitly state which mode was tested.
3. Run frontend lint, unit tests and build; backend Maven verify/tests; E2E as available; capture real pass/fail/blocked results.
4. Check API docs and mock fixtures match the actual backend; check error/empty/loading states and accessible labels.
5. Confirm demo/telemetry provenance is visible. Audit unexpected outbound network probes, exposed secrets and unsafe host/user inputs.
6. Update `docs/IMPLEMENTATION_PLAN.md` checkboxes and `docs/ANNUAL_GOAL_EVIDENCE.md` when functionality is objectively demonstrable.
7. Produce concise output with: tested commands, outcomes, evidence paths, major open issues, next milestone. **Do not claim a Coursera certificate, deployed infrastructure or a passing test that has not been verified.**

Prefer remediation of high-priority faults over cosmetic enhancements. Do not disable failing tests to meet a milestone.
