// Contract rules for list endpoints (docs/API_CONTRACT.md §1, §4, C8–C10):
// parameter validation, filtering, sorting and the Page<T> envelope.
// Pure functions, so the backend (M4) can mirror them test by test.

import {
  DEFAULT_INCIDENT_SORT,
  DEFAULT_PAGE_SIZE,
  INCIDENT_SORT_OPTIONS,
  MAX_PAGE_SIZE,
} from '../../lib/listOptions.js'
import { INCIDENT_STATUS, MONITOR_STATUS_ORDER } from '../../lib/status.js'
import { TIME_RANGES } from '../../lib/timeRange.js'
import { ApiError } from '../apiError.js'
import { compareByTimeDesc } from './domain.js'

const INCIDENT_STATUSES = Object.values(INCIDENT_STATUS)
const INCIDENT_SORTS = INCIDENT_SORT_OPTIONS.map((option) => option.value)

export function badRequest(detail) {
  return new ApiError({ status: 400, title: 'Invalid request parameters', detail })
}

function parseInteger(value, { name, fallback, min, max }) {
  if (value === undefined || value === null || value === '') return fallback
  const number = Number(value)
  if (!Number.isInteger(number) || number < min || number > max) {
    throw badRequest(`Parameter "${name}" must be an integer between ${min} and ${max}.`)
  }
  return number
}

function parseEnum(value, { name, allowed, fallback = null }) {
  if (value === undefined || value === null || value === '') return fallback
  if (!allowed.includes(value)) {
    throw badRequest(`Parameter "${name}" must be one of: ${allowed.join(', ')}.`)
  }
  return value
}

export function parsePaging({ page, size }) {
  return {
    page: parseInteger(page, { name: 'page', fallback: 0, min: 0, max: Number.MAX_SAFE_INTEGER }),
    size: parseInteger(size, {
      name: 'size',
      fallback: DEFAULT_PAGE_SIZE,
      min: 1,
      max: MAX_PAGE_SIZE,
    }),
  }
}

export function parseRange(range) {
  return parseEnum(range, { name: 'range', allowed: Object.keys(TIME_RANGES), fallback: '24h' })
}

/** Page<T> envelope (contract §3.5). A page past the end is valid and simply empty. */
export function paginate(items, { page, size }) {
  return {
    items: items.slice(page * size, page * size + size),
    page,
    size,
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
  }
}

const byNameThenId = (a, b) =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.id.localeCompare(b.id)

/** C8: case-insensitive search on name and target URL; results sorted by name. */
export function queryMonitors(monitors, params = {}) {
  const paging = parsePaging(params)
  const status = parseEnum(params.status, { name: 'status', allowed: MONITOR_STATUS_ORDER })
  const enabled = parseEnum(params.enabled === undefined ? undefined : String(params.enabled), {
    name: 'enabled',
    allowed: ['true', 'false'],
  })
  const search = (params.search ?? '').trim().toLowerCase()

  const matches = monitors
    .filter((monitor) => !status || monitor.currentStatus === status)
    .filter((monitor) => enabled === null || String(monitor.enabled) === enabled)
    .filter(
      (monitor) =>
        !search ||
        monitor.name.toLowerCase().includes(search) ||
        monitor.targetUrl.toLowerCase().includes(search),
    )
    .sort(byNameThenId)

  return paginate(matches, paging)
}

/** C9: incidents filtered by status/monitor; sort allowlist, newest first by default. */
export function queryIncidents(incidents, params = {}) {
  const paging = parsePaging(params)
  const status = parseEnum(params.status, { name: 'status', allowed: INCIDENT_STATUSES })
  const sort = parseEnum(params.sort, {
    name: 'sort',
    allowed: INCIDENT_SORTS,
    fallback: DEFAULT_INCIDENT_SORT,
  })
  // Both directions keep the stable tie-break by ascending id (contract §1).
  const comparator =
    sort === 'openedAt,asc'
      ? (a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt) || a.id.localeCompare(b.id)
      : compareByTimeDesc('openedAt')

  const matches = incidents
    .filter((incident) => !status || incident.status === status)
    .filter((incident) => !params.monitorId || incident.monitorId === params.monitorId)
    .sort(comparator)

  return paginate(matches, paging)
}
