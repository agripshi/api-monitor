import { useFetch } from '../../../hooks/useFetch.js'
import { dashboardApi } from '../../../services'

// Defined outside the hook so its identity never changes (useFetch lists it as a dependency).
const fetchSummary = (range, signal) => dashboardApi.getSummary({ range }, { signal })

/**
 * `GET /dashboard/summary?range=…`. While a new range loads, the previous summary stays on
 * screen (`isUpdating`) instead of flashing a skeleton. No polling: the "Refresh" button
 * in the header reloads the data on demand.
 */
export function useDashboardSummary(range) {
  return useFetch(fetchSummary, range, { keepPrevious: true })
}
