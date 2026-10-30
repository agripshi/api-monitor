// Query key factory: the single place where cache keys are defined.
// Keys are hierarchical, so invalidating ['monitors'] (M3 mutations) refreshes every monitor query.

export const queryKeys = {
  dashboard: {
    all: ['dashboard'],
    summary: (range) => ['dashboard', 'summary', { range }],
  },
  monitors: {
    all: ['monitors'],
    lists: ['monitors', 'list'],
    list: (params) => ['monitors', 'list', params],
    detail: (id) => ['monitors', 'detail', id],
    checks: (id, params) => ['monitors', 'checks', id, params],
  },
  incidents: {
    all: ['incidents'],
    list: (params) => ['incidents', 'list', params],
  },
}
