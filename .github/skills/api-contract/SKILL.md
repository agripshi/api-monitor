---
name: api-contract
description: Use when creating or changing API Monitor REST routes, DTOs, backend validations, mock adapters, API integration, JSON schemas, error handling or database-backed behavior.
---

# Contract-First API Change

1. Read section 5 and 6 of `API_MONITOR_MASTER_SPEC.md` and the current `docs/API_CONTRACT.md`.
2. Define explicit request/response shape, status codes, pagination, nullable values and UTC timestamp format. No JPA entities across the HTTP boundary.
3. Update API contract first (or together in the same change), then corresponding Spring MVC DTO/service, frontend API module, mock adapter, tests and examples.
4. Verify domain invariants for UP/DEGRADED/DOWN/UNKNOWN, stale checks, incidents, `24h|7d`, and availability/p95 null semantics.
5. Preserve versioned `/api/v1` paths. Use clear validation errors and `404` for unknown/archive IDs.
6. Ensure SIMULATED means no outbound network calls; no automatic target URL probes or redirects.
7. Add boundary, invalid-input, not-found, and typical happy-path tests; run applicable suites, record outcomes and update plan.

**Change checklist:** API docs ✓ · backend DTOs ✓ · fixtures/mock ✓ · frontend consumers ✓ · tests ✓ · any migration ✓ · user-facing copy ✓.
