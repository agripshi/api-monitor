import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/queryKeys.js'
import { incidentsApi } from '../../../services'

/** Server state for `GET /incidents`. `params` = { page (0-based), size, status, sort, monitorId }. */
export function useIncidents(params) {
  return useQuery({
    queryKey: queryKeys.incidents.list(params),
    queryFn: ({ signal }) => incidentsApi.list(params, { signal }),
    placeholderData: keepPreviousData,
  })
}
