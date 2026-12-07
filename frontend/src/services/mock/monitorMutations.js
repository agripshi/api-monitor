// Write rules of the mock backend (POST / PATCH / DELETE /monitors, GET /monitors/{id}/checks).
// Pure functions over the in-memory dataset, so the Spring backend (M4) can mirror them.

import { MAX_CHECKS_LIMIT } from '../../lib/listOptions.js'
import {
  MONITOR_CREATE_FIELDS,
  MONITOR_MODE,
  MONITOR_PATCH_FIELDS,
  validateMonitor,
} from '../../lib/validation.js'
import { ApiError } from '../apiError.js'
import { MONITOR_STATUS } from '../../lib/status.js'
import { classifySuccessfulCheck, deriveIncidents, filterChecksInRange } from './domain.js'
import { badRequest, parseRange } from './listQueries.js'

const validationFailed = (fieldErrors) =>
  new ApiError({
    status: 400,
    title: 'Validation failed',
    detail: 'The submitted monitor data is invalid.',
    fieldErrors,
  })

export const monitorNotFound = () =>
  new ApiError({ status: 404, title: 'Not Found', detail: 'Monitor not found.' })

/** Contract §4: unknown fields are rejected (400) instead of being silently ignored. */
function assertKnownFields(body, allowed) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationFailed({ body: 'Request body must be a JSON object.' })
  }
  const unknown = Object.keys(body).filter((field) => !allowed.includes(field))
  if (unknown.length > 0) {
    throw validationFailed(
      Object.fromEntries(unknown.map((field) => [field, 'This field is not supported.'])),
    )
  }
}

/** Trims text and turns an empty description into null, as the API stores it. */
function normalize(body) {
  const result = { ...body }
  if (typeof result.name === 'string') result.name = result.name.trim()
  if (typeof result.targetUrl === 'string') result.targetUrl = result.targetUrl.trim()
  if (Object.hasOwn(result, 'description')) {
    const description = typeof result.description === 'string' ? result.description.trim() : ''
    result.description = description || null
  }
  for (const field of ['degradedThresholdMs', 'timeoutMs', 'intervalSeconds']) {
    if (typeof result[field] === 'string' && result[field].trim() !== '') {
      result[field] = Number(result[field])
    }
  }
  return result
}

function findActiveMonitor(dataset, id) {
  const monitor = dataset.monitors.find((candidate) => candidate.id === id && !candidate.archivedAt)
  if (!monitor) throw monitorNotFound()
  return monitor
}

export function createMonitor(dataset, body, { now = new Date(), createId } = {}) {
  assertKnownFields(body, MONITOR_CREATE_FIELDS)
  // 422: well-formed request that business rules forbid (contract §4, "400 o 422?").
  if (body.mode !== undefined && body.mode !== MONITOR_MODE.SIMULATED) {
    throw new ApiError({
      status: 422,
      title: 'Unprocessable request',
      detail: 'Only SIMULATED monitors are supported.',
    })
  }

  const input = normalize({
    description: null,
    enabled: true,
    degradedThresholdMs: 800,
    timeoutMs: 3000,
    intervalSeconds: 300,
    ...body,
    mode: MONITOR_MODE.SIMULATED,
  })
  const fieldErrors = validateMonitor(input)
  if (Object.keys(fieldErrors).length > 0) throw validationFailed(fieldErrors)

  const timestamp = new Date(now).toISOString()
  const monitor = {
    id: createId(),
    ...input,
    createdAt: timestamp,
    updatedAt: timestamp,
    archivedAt: null,
  }
  dataset.monitors.push(monitor)
  return monitor
}

export function updateMonitor(dataset, id, body, { now = new Date() } = {}) {
  const monitor = findActiveMonitor(dataset, id)
  assertKnownFields(body, MONITOR_PATCH_FIELDS)

  const changes = normalize(body)
  // Validate the merged result so cross-field rules (timeout >= threshold) also apply to partial updates.
  const merged = { ...monitor, ...changes }
  const fieldErrors = validateMonitor(
    Object.fromEntries(MONITOR_PATCH_FIELDS.map((field) => [field, merged[field]])),
  )
  const relevant = Object.fromEntries(
    Object.entries(fieldErrors).filter(
      ([field]) =>
        Object.hasOwn(changes, field) ||
        (field === 'timeoutMs' && Object.hasOwn(changes, 'degradedThresholdMs')),
    ),
  )
  if (Object.keys(relevant).length > 0) throw validationFailed(relevant)

  Object.assign(monitor, changes, { updatedAt: new Date(now).toISOString() })
  return monitor
}

/** Soft delete (contract §3.1): the record stays, it just disappears from lists and detail. */
export function archiveMonitor(dataset, id, { now = new Date() } = {}) {
  const monitor = findActiveMonitor(dataset, id)
  monitor.archivedAt = new Date(now).toISOString()
  monitor.updatedAt = monitor.archivedAt
}

/**
 * `POST /monitors/{id}/checks/simulate`: appends one SIMULATED check (never an HTTP request),
 * then re-derives the monitor's incidents. 409 for a disabled monitor, like the backend.
 */
export function runSimulatedCheck(dataset, id, { now = new Date(), random, createId } = {}) {
  const monitor = findActiveMonitor(dataset, id)
  if (!monitor.enabled) {
    throw new ApiError({
      status: 409,
      title: 'Conflict',
      detail: 'The monitor is disabled: enable it to run a check.',
    })
  }

  const outcome = random()
  const checkedAt = new Date(now).toISOString()
  let result
  if (outcome < 0.15) {
    result = {
      status: MONITOR_STATUS.DOWN,
      responseTimeMs: null,
      httpStatusCode: null,
      errorCode: 'TIMEOUT',
    }
  } else {
    const responseTimeMs = Math.round(
      monitor.degradedThresholdMs * (outcome < 0.35 ? 1.1 + random() * 0.4 : 0.2 + random() * 0.6),
    )
    result = {
      status: classifySuccessfulCheck(responseTimeMs, monitor.degradedThresholdMs),
      responseTimeMs,
      httpStatusCode: 200,
      errorCode: null,
    }
  }

  const check = {
    id: createId(),
    monitorId: id,
    checkedAt,
    ...result,
    source: 'SIMULATED',
  }
  dataset.checks.push(check)
  // Range queries treat "now" as generatedAt (exclusive), so move it just past the new check.
  dataset.generatedAt = new Date(new Date(checkedAt).getTime() + 1).toISOString()

  const ascending = dataset.checks
    .filter((candidate) => candidate.monitorId === id)
    .sort((a, b) => new Date(a.checkedAt) - new Date(b.checkedAt))
  dataset.incidents = [
    ...dataset.incidents.filter((incident) => incident.monitorId !== id),
    ...deriveIncidents(monitor, ascending, createId),
  ]
  return check
}

/** `GET /monitors/{id}/checks`: newest first, limited (C11). */
export function queryChecks(dataset, id, { range, limit } = {}) {
  findActiveMonitor(dataset, id)
  const parsedRange = parseRange(range)
  const parsedLimit = limit === undefined || limit === '' ? 100 : Number(limit)
  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_CHECKS_LIMIT) {
    throw badRequest(`Parameter "limit" must be an integer between 1 and ${MAX_CHECKS_LIMIT}.`)
  }
  const ofMonitor = dataset.checks.filter((check) => check.monitorId === id)
  return filterChecksInRange(ofMonitor, parsedRange, dataset.generatedAt)
    .sort((a, b) => new Date(b.checkedAt) - new Date(a.checkedAt) || a.id.localeCompare(b.id))
    .slice(0, parsedLimit)
}
