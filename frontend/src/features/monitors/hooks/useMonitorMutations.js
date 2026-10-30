import { useMutation, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '../../../lib/queryKeys.js'
import { monitorsApi } from '../../../services'

/**
 * Mutations (POST / PATCH / DELETE) change server state, so after each success the cached
 * reads that may now be wrong are invalidated: TanStack Query refetches the ones on screen
 * and marks the others stale. The dashboard aggregates monitors, so it is always included.
 */
function useInvalidateAfterWrite() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.monitors.lists }),
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all }),
      // Incidents carry the monitor name (denormalised), so a rename makes them stale too.
      queryClient.invalidateQueries({ queryKey: queryKeys.incidents.all }),
    ])
}

/** `POST /monitors`. Resolves with the created monitor (its `id` is needed for navigation). */
export function useCreateMonitor() {
  const invalidate = useInvalidateAfterWrite()
  return useMutation({
    mutationFn: (payload) => monitorsApi.create(payload),
    onSuccess: invalidate,
  })
}

/** `PATCH /monitors/{id}`. The updated monitor also replaces its cached detail. */
export function useUpdateMonitor(monitorId) {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateAfterWrite()
  return useMutation({
    mutationFn: (payload) => monitorsApi.update(monitorId, payload),
    onSuccess: (monitor) => {
      queryClient.setQueryData(queryKeys.monitors.detail(monitorId), monitor)
      return invalidate()
    },
  })
}

/** `DELETE /monitors/{id}` (soft delete). */
export function useArchiveMonitor(monitorId) {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateAfterWrite()
  return useMutation({
    mutationFn: () => monitorsApi.archive(monitorId),
    onSuccess: () => {
      // An archived monitor answers 404: drop its detail and checks instead of refetching them.
      queryClient.removeQueries({ queryKey: queryKeys.monitors.detail(monitorId) })
      queryClient.removeQueries({ queryKey: ['monitors', 'checks', monitorId] })
      return invalidate()
    },
  })
}
