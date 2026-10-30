import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/queryKeys.js'
import { monitorsApi } from '../../../services'

/**
 * Server state for `GET /monitors` (paged envelope). `params` = { page (0-based), size,
 * search, status, enabled }. keepPreviousData keeps the current page visible while the
 * next one loads, so the table does not jump while paginating or filtering.
 * `options` are extra useQuery options for a specific screen (e.g. `refetchInterval`).
 */
export function useMonitors(params, options = {}) {
  return useQuery({
    queryKey: queryKeys.monitors.list(params),
    queryFn: ({ signal }) => monitorsApi.list(params, { signal }),
    placeholderData: keepPreviousData,
    ...options,
  })
}

/** Server state for `GET /monitors/{id}`; a 404 surfaces as an ApiError (not retried). */
export function useMonitor(monitorId) {
  return useQuery({
    queryKey: queryKeys.monitors.detail(monitorId),
    queryFn: ({ signal }) => monitorsApi.getById(monitorId, { signal }),
    enabled: Boolean(monitorId),
  })
}

/** Server state for `GET /monitors/{id}/checks` (newest first). */
export function useMonitorChecks(monitorId, params) {
  return useQuery({
    queryKey: queryKeys.monitors.checks(monitorId, params),
    queryFn: ({ signal }) => monitorsApi.listChecks(monitorId, params, { signal }),
    enabled: Boolean(monitorId),
  })
}
