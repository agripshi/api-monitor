// Central place where environment variables are read and validated.
// Components never read import.meta.env directly: they import this object.

// 'api' will be added in milestone M5, once the Spring Boot REST API exists.
export const SUPPORTED_DATA_SOURCES = ['mock']

export function resolveConfig(env) {
  const requested = (env.VITE_DATA_SOURCE ?? 'mock').trim().toLowerCase()
  const dataSource = SUPPORTED_DATA_SOURCES.includes(requested) ? requested : 'mock'

  if (dataSource !== requested) {
    console.warn(
      `[config] VITE_DATA_SOURCE="${requested}" is not supported yet; falling back to "mock".`,
    )
  }

  return Object.freeze({
    dataSource,
    apiBaseUrl: env.VITE_API_BASE_URL || '/api/v1',
  })
}

export const config = resolveConfig(import.meta.env)
