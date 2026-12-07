import { useFetch } from '../../../hooks/useFetch.js'
import { incidentsApi } from '../../../services'

const fetchIncidents = (params, signal) => incidentsApi.list(params, { signal })

/** `GET /incidents`. `params` = { page (0-based), size, status, sort, monitorId }. */
export function useIncidents(params) {
  return useFetch(fetchIncidents, params, { keepPrevious: true })
}
