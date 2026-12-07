import { useFetch } from '../../../hooks/useFetch.js'
import { monitorsApi } from '../../../services'

const fetchMonitors = (params, signal) => monitorsApi.list(params, { signal })
const fetchMonitor = (id, signal) => monitorsApi.getById(id, { signal })
const fetchChecks = ({ id, params }, signal) => monitorsApi.listChecks(id, params, { signal })

/**
 * `GET /monitors` (paged envelope). `params` = { page (0-based), size, search, status, enabled }.
 * The current page stays visible while the next one loads, so the table does not jump.
 */
export function useMonitors(params) {
  return useFetch(fetchMonitors, params, { keepPrevious: true })
}

/** `GET /monitors/{id}`; a 404 surfaces as an ApiError in `error`. */
export function useMonitor(monitorId) {
  return useFetch(fetchMonitor, monitorId)
}

/** `GET /monitors/{id}/checks` (newest first). */
export function useMonitorChecks(monitorId, params) {
  return useFetch(fetchChecks, { id: monitorId, params })
}
