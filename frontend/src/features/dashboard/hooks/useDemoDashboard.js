import { useMemo } from 'react'
import { getDemoDashboardSummary, getDemoMonitors } from '../../../services/mock/demoStore.js'

/**
 * M1 data source for the dashboard: derives the summary for `range` from the
 * in-memory demo dataset. useMemo recomputes only when `range` changes.
 *
 * M2 replaces the body with TanStack Query (`useQuery`) calling the service layer,
 * adding loading/error states; DashboardPage's presentational children stay unchanged.
 */
export function useDemoDashboard(range) {
  const summary = useMemo(() => getDemoDashboardSummary(range), [range])
  const monitors = useMemo(() => getDemoMonitors().filter((monitor) => monitor.enabled), [])
  return { summary, monitors }
}
