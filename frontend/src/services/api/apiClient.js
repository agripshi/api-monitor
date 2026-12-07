import { config } from '../../lib/config.js'
import { ApiError } from '../apiError.js'

/** Drops empty values so `?search=&status=` never reaches the server. */
export function buildUrl(path, params = {}, baseUrl = config.apiBaseUrl) {
  // Resolving against the page origin also makes relative bases (e.g. /api/v1) work in tests.
  const url = new URL(`${baseUrl}${path}`, globalThis.location?.origin)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value)
  }
  return url
}

async function toApiError(response) {
  const body = await response.json().catch(() => null)
  return new ApiError({
    status: response.status,
    title: body?.title || response.statusText || 'Request failed',
    detail: body?.detail ?? null,
    fieldErrors: body?.fieldErrors ?? null,
  })
}

/**
 * Thin wrapper around fetch for the REST API: JSON in/out, errors normalized to ApiError.
 * `signal` comes from the caller (useFetch), which aborts requests that are no longer needed.
 */
export async function request(path, { method = 'GET', params, body, signal } = {}) {
  let response
  try {
    response = await fetch(buildUrl(path, params), {
      method,
      signal,
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError({
      status: 0,
      title: 'Network error',
      detail: 'The server could not be reached.',
    })
  }

  if (!response.ok) throw await toApiError(response)
  return response.status === 204 ? null : response.json()
}
