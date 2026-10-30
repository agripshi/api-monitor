---
name: react-feature
description: Use for implementing or refactoring an API Monitor React feature, screen, reusable component, custom Hook, query, form, or frontend test.
---

# React Feature Delivery

Use `API_MONITOR_MASTER_SPEC.md` and the current implementation plan. For each requested feature:

1. **Contract and UX:** identify route, user journey, inputs/outputs, status values, API/mocks and loading/error/empty states. Avoid UI implementations that contradict source data semantics.
2. **Component decomposition:** separate feature page, presentational components, service access and custom Hook only when useful. Reuse `components/ui/` and status/date formatters.
3. **State decision:** local `useState` for form/dialog/ephemeral interactions, URL search params for shareable filters, TanStack Query for server state. Do not mirror query data in state unnecessarily.
4. **Data mode:** feature runs with `mock` and `api` adapters without page/component rewrites; demo data stays visibly labeled.
5. **Accessibility and responsiveness:** label fields, keyboard-capable controls, visible focus, no color-only status, mobile-ready layout, semantic loading errors and empty state.
6. **Tests:** at least successful path, one failure path, edge/empty case where relevant; use RTL + userEvent + MSW/fixtures.
7. **Verify and teach:** run lint/test/build where possible, update plan, and add to `docs/LEARNING_LOG.md` 2–5 bullets explaining React concepts applied and one comparison with Angular if helpful.

Do not add a new library, global state solution, CSS system or experimental React feature without an architectural reason recorded in `docs/DECISIONS.md`.
