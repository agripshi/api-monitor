import { QueryClient } from '@tanstack/react-query'
import { isRetryableError } from '../services/apiError.js'

/**
 * App-wide TanStack Query defaults.
 * - staleTime: data younger than 30 s is served from cache without refetching.
 * - retry: up to 2 retries, only for network/5xx errors (a 400/404 won't fix itself).
 * Tests pass `{ retry: false }` to fail fast.
 */
export function createQueryClient(queryOverrides = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => isRetryableError(error) && failureCount < 2,
        ...queryOverrides,
      },
    },
  })
}
