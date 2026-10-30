import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '../../lib/listOptions.js'
import { MONITOR_STATUS_ORDER } from '../../lib/status.js'
import { readEnumParam, readIntOptionParam, readPositiveIntParam } from '../../lib/urlParams.js'

/**
 * Reads the monitor list filters from the URL, e.g. /monitors?search=api&status=DOWN&page=2.
 * Invalid values fall back to defaults instead of breaking the page.
 * `page` is 1-based in the URL (readable for users); the API is 0-based.
 */
export function readMonitorListParams(searchParams) {
  return {
    search: (searchParams.get('search') ?? '').trim(),
    status: readEnumParam(searchParams, 'status', MONITOR_STATUS_ORDER),
    page: readPositiveIntParam(searchParams, 'page'),
    size: readIntOptionParam(searchParams, 'size', PAGE_SIZE_OPTIONS, DEFAULT_PAGE_SIZE),
  }
}

/** URL filters -> `GET /monitors` query parameters. */
export function toMonitorsQuery({ search, status, page, size }) {
  return { search, status, page: page - 1, size }
}
