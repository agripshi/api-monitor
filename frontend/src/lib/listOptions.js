// List-endpoint constants shared by the UI and the mock adapter (docs/API_CONTRACT.md §1, C9).

export const DEFAULT_PAGE_SIZE = 10
export const MAX_PAGE_SIZE = 100

/** Page sizes offered by the UI ("Rows per page"). */
export const PAGE_SIZE_OPTIONS = [5, 10, 20]

/** Allowlist for `GET /incidents?sort=` (never pass raw user input to the backend). */
export const INCIDENT_SORT_OPTIONS = [
  { value: 'openedAt,desc', label: 'Newest first' },
  { value: 'openedAt,asc', label: 'Oldest first' },
]
export const DEFAULT_INCIDENT_SORT = INCIDENT_SORT_OPTIONS[0].value

/** GET /monitors/{id}/checks: default and maximum limit (C11). */
export const DEFAULT_CHECKS_LIMIT = 100
export const MAX_CHECKS_LIMIT = 500
