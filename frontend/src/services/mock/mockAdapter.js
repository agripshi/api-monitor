import { config } from '../../lib/config.js'
import { ApiError } from '../apiError.js'
import { getDemoDataset } from './demoStore.js'
import { buildDashboardSummary, listIncidentDtos, listMonitorDtos } from './domain.js'
import { parseRange, queryIncidents, queryMonitors } from './listQueries.js'

/** Resolves after `ms`, or rejects with an AbortError if TanStack Query cancels the request. */
function delay(ms, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer)
      reject(new DOMException('The request was aborted.', 'AbortError'))
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort)
      resolve()
    }, ms)
    if (signal?.aborted) abort()
    else signal?.addEventListener('abort', abort, { once: true })
  })
}

/**
 * Wraps a synchronous query on the demo dataset so it behaves like a network call:
 * asynchronous, with simulated latency, optional simulated failures (VITE_MOCK_FAILURE_RATE)
 * and a JSON round trip, so callers receive exactly what the REST API would send.
 */
async function simulateCall(handler, signal) {
  await delay(config.mockLatencyMs, signal)
  if (Math.random() < config.mockFailureRate) {
    throw new ApiError({
      status: 503,
      title: 'Service unavailable',
      detail: 'Simulated failure from the mock adapter (VITE_MOCK_FAILURE_RATE).',
    })
  }
  return JSON.parse(JSON.stringify(handler(getDemoDataset())))
}

const notFound = () =>
  new ApiError({ status: 404, title: 'Not Found', detail: 'Monitor not found.' })

// Mock adapter: same functions, arguments, results and errors as services/api/apiAdapter.js.
export const mockAdapter = {
  dashboard: {
    getSummary: ({ range }, { signal } = {}) =>
      simulateCall((dataset) => buildDashboardSummary(dataset, parseRange(range)), signal),
  },
  monitors: {
    list: (params = {}, { signal } = {}) =>
      simulateCall((dataset) => queryMonitors(listMonitorDtos(dataset), params), signal),
    getById: (id, { signal } = {}) =>
      simulateCall((dataset) => {
        const monitor = listMonitorDtos(dataset).find((candidate) => candidate.id === id)
        if (!monitor) throw notFound()
        return monitor
      }, signal),
  },
  incidents: {
    list: (params = {}, { signal } = {}) =>
      simulateCall((dataset) => queryIncidents(listIncidentDtos(dataset), params), signal),
  },
}
