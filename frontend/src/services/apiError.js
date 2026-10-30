/**
 * Normalized error thrown by BOTH adapters (mock and api), shaped after the
 * ProblemDetail response of the REST API (docs/API_CONTRACT.md §3.6).
 * UI code only relies on `status`, `title`, `detail` and `fieldErrors`.
 * `status` is 0 when the server could not be reached at all.
 */
export class ApiError extends Error {
  constructor({ status, title, detail = null, fieldErrors = null }) {
    super(detail ?? title)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.detail = detail
    this.fieldErrors = fieldErrors
  }
}

export const isNotFoundError = (error) => error instanceof ApiError && error.status === 404

/** Client errors (4xx) will not succeed on retry; network and server errors might. */
export const isRetryableError = (error) =>
  !(error instanceof ApiError) || error.status === 0 || error.status >= 500
