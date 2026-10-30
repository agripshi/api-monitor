import {
  DEFAULT_INCIDENT_SORT,
  DEFAULT_PAGE_SIZE,
  INCIDENT_SORT_OPTIONS,
  PAGE_SIZE_OPTIONS,
} from '../../lib/listOptions.js'
import { INCIDENT_STATUS } from '../../lib/status.js'
import { readEnumParam, readIntOptionParam, readPositiveIntParam } from '../../lib/urlParams.js'

const SORT_VALUES = INCIDENT_SORT_OPTIONS.map((option) => option.value)

/** Reads /incidents?status=OPEN&sort=openedAt,asc&page=2 with validation and defaults. */
export function readIncidentListParams(searchParams) {
  return {
    status: readEnumParam(searchParams, 'status', Object.values(INCIDENT_STATUS)),
    sort: readEnumParam(searchParams, 'sort', SORT_VALUES, DEFAULT_INCIDENT_SORT),
    page: readPositiveIntParam(searchParams, 'page'),
    size: readIntOptionParam(searchParams, 'size', PAGE_SIZE_OPTIONS, DEFAULT_PAGE_SIZE),
  }
}

/** URL filters -> `GET /incidents` query parameters (page is 0-based in the API). */
export function toIncidentsQuery({ status, sort, page, size }) {
  return { status, sort, page: page - 1, size }
}
