import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/queryKeys.js'
import { dashboardApi } from '../../../services'

// Spec §2: refresh every 30–60 s while the dashboard is visible. TanStack Query pauses
// interval refetches while the browser tab is hidden (refetchIntervalInBackground: false).
export const DASHBOARD_REFETCH_INTERVAL_MS = 60_000

/**
 * Server state for `GET /dashboard/summary?range=…`.
 * The range is part of the query key: each range has its own cache entry, and switching
 * back to an already loaded range is instant. While a new range loads, the previous
 * summary stays on screen (`isPlaceholderData`) instead of flashing a skeleton.
 */
export function useDashboardSummary(range) {
  return useQuery({
    queryKey: queryKeys.dashboard.summary(range),
    queryFn: ({ signal }) => dashboardApi.getSummary({ range }, { signal }),
    placeholderData: keepPreviousData,
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  })
}
