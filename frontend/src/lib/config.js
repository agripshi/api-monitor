// Central place where environment variables are read and validated.
// Components never read import.meta.env directly: they import this object.

export const SUPPORTED_DATA_SOURCES = ['mock', 'api']

const DEFAULT_MOCK_LATENCY_MS = 400

function parseNumber(raw, { fallback, min, max }) {
  const value = Number(raw)
  if (raw === undefined || raw === '' || !Number.isFinite(value)) return fallback
  return Math.min(Math.max(value, min), max)
}

export function resolveConfig(env) {
  const requested = (env.VITE_DATA_SOURCE ?? 'mock').trim().toLowerCase()
  const dataSource = SUPPORTED_DATA_SOURCES.includes(requested) ? requested : 'mock'

  if (dataSource !== requested) {
    console.warn(`[config] VITE_DATA_SOURCE="${requested}" is not supported; using "mock".`)
  }

  return Object.freeze({
    dataSource,
    apiBaseUrl: env.VITE_API_BASE_URL || '/api/v1',
    // Mock adapter only: fake network latency (0 in unit tests) and share of failing calls.
    mockLatencyMs: parseNumber(env.VITE_MOCK_LATENCY_MS, {
      fallback: env.MODE === 'test' ? 0 : DEFAULT_MOCK_LATENCY_MS,
      min: 0,
      max: 10_000,
    }),
    mockFailureRate: parseNumber(env.VITE_MOCK_FAILURE_RATE, { fallback: 0, min: 0, max: 1 }),
  })
}

export const config = resolveConfig(import.meta.env)
