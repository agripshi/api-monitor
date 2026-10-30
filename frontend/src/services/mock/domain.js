// Pure domain rules shared by the mock adapter (spec §5).
// The Spring Boot backend (M4) must implement the same rules; tests document them.

import { INCIDENT_STATUS, MONITOR_STATUS } from '../../lib/status.js'
import { getTimeRange } from '../../lib/timeRange.js'

const STALE_FACTOR = 3
const RECENT_INCIDENTS_LIMIT = 5

const toMs = (iso) => Date.parse(iso)
const round1 = (value) => (value === null ? null : Math.round(value * 10) / 10)

/** Most recent first, stable tie-break by id (spec §5.4). */
export function compareByTimeDesc(timeField) {
  return (a, b) => toMs(b[timeField]) - toMs(a[timeField]) || a.id.localeCompare(b.id)
}

export function classifySuccessfulCheck(responseTimeMs, degradedThresholdMs) {
  return responseTimeMs > degradedThresholdMs ? MONITOR_STATUS.DEGRADED : MONITOR_STATUS.UP
}

/** UNKNOWN when never checked or when the last check is older than 3 × interval. */
export function computeCurrentStatus(monitor, latestCheck, now) {
  if (!latestCheck) return MONITOR_STATUS.UNKNOWN
  const ageMs = toMs(now) - toMs(latestCheck.checkedAt)
  if (ageMs > STALE_FACTOR * monitor.intervalSeconds * 1000) return MONITOR_STATUS.UNKNOWN
  return latestCheck.status
}

export function isActiveMonitor(monitor) {
  return monitor.enabled && !monitor.archivedAt
}

/** Groups checks by monitorId, each list sorted most recent first. */
export function groupChecksByMonitor(checks) {
  const groups = new Map()
  for (const check of checks) {
    if (!groups.has(check.monitorId)) groups.set(check.monitorId, [])
    groups.get(check.monitorId).push(check)
  }
  for (const list of groups.values()) list.sort(compareByTimeDesc('checkedAt'))
  return groups
}

/** Monitor DTO = stored fields + derived fields (never stored, always computed). */
export function toMonitorDto(monitor, checksDesc, now) {
  const latest = checksDesc?.[0] ?? null
  return {
    ...monitor,
    currentStatus: computeCurrentStatus(monitor, latest, now),
    lastCheckedAt: latest?.checkedAt ?? null,
    lastResponseTimeMs: latest?.responseTimeMs ?? null,
  }
}

/** Nearest-rank percentile on an ascending array: sorted[ceil(p * N) - 1]. */
export function nearestRankPercentile(sortedAsc, percentile) {
  if (sortedAsc.length === 0) return null
  const rank = Math.ceil(percentile * sortedAsc.length)
  return sortedAsc[Math.max(rank, 1) - 1]
}

/** Availability, error rate and latency stats for a set of checks (null when empty). */
export function computeCheckMetrics(checks) {
  const total = checks.length
  const down = checks.filter((check) => check.status === MONITOR_STATUS.DOWN).length
  const latencies = checks
    .filter((check) => check.status !== MONITOR_STATUS.DOWN && check.responseTimeMs !== null)
    .map((check) => check.responseTimeMs)
    .sort((a, b) => a - b)
  const latencySum = latencies.reduce((sum, value) => sum + value, 0)

  return {
    checkCount: total,
    downCount: down,
    availabilityPercent: total === 0 ? null : round1(((total - down) / total) * 100),
    errorRatePercent: total === 0 ? null : round1((down / total) * 100),
    avgResponseTimeMs: latencies.length === 0 ? null : round1(latencySum / latencies.length),
    p95ResponseTimeMs: nearestRankPercentile(latencies, 0.95),
  }
}

/** Checks inside [now - duration, now): inclusive lower bound, exclusive upper bound. */
export function filterChecksInRange(checks, range, now) {
  const upper = toMs(now)
  const lower = upper - getTimeRange(range).durationMs
  return checks.filter((check) => {
    const time = toMs(check.checkedAt)
    return time >= lower && time < upper
  })
}

/** Hourly (24h) or daily (7d) UTC buckets; empty buckets keep null latency (no fake zeros). */
export function buildTrend(checksInRange, range, now) {
  const { durationMs, bucketMs } = getTimeRange(range)
  const upper = toMs(now)
  const firstBucket = Math.floor((upper - durationMs) / bucketMs) * bucketMs
  const buckets = new Map()
  for (let start = firstBucket; start < upper; start += bucketMs) buckets.set(start, [])

  for (const check of checksInRange) {
    const start = Math.floor(toMs(check.checkedAt) / bucketMs) * bucketMs
    buckets.get(start)?.push(check)
  }

  return [...buckets.entries()].map(([start, bucketChecks]) => {
    const metrics = computeCheckMetrics(bucketChecks)
    return {
      timestamp: new Date(start).toISOString(),
      avgResponseTimeMs: metrics.avgResponseTimeMs,
      p95ResponseTimeMs: metrics.p95ResponseTimeMs,
      checkCount: metrics.checkCount,
      downCount: metrics.downCount,
    }
  })
}

/**
 * Incident rules (spec §5.3): open on transition non-DOWN -> DOWN, keep the same
 * open incident for consecutive DOWN checks, resolve on the next UP/DEGRADED check.
 */
export function deriveIncidents(monitor, checksAsc, createId) {
  const incidents = []
  let open = null

  for (const check of checksAsc) {
    if (check.status === MONITOR_STATUS.DOWN && !open) {
      open = {
        id: createId(),
        monitorId: monitor.id,
        title: 'Health check failed',
        severity: severityFor(check),
        openedAt: check.checkedAt,
        resolvedAt: null,
        cause: causeFor(check, monitor),
      }
      incidents.push(open)
    } else if (check.status !== MONITOR_STATUS.DOWN && open) {
      open.resolvedAt = check.checkedAt
      open = null
    }
  }
  return incidents
}

function severityFor(check) {
  const clientError = check.httpStatusCode >= 400 && check.httpStatusCode < 500
  return check.errorCode === 'HTTP_ERROR' && clientError ? 'WARNING' : 'CRITICAL'
}

function causeFor(check, monitor) {
  if (check.errorCode === 'TIMEOUT') return `Simulated timeout after ${monitor.timeoutMs} ms`
  if (check.errorCode === 'HTTP_ERROR') return `Simulated HTTP ${check.httpStatusCode} response`
  return 'Simulated check failure'
}

export function toIncidentDto(incident, monitorsById) {
  return {
    ...incident,
    monitorName: monitorsById.get(incident.monitorId)?.name ?? 'Unknown monitor',
    status: incident.resolvedAt ? INCIDENT_STATUS.RESOLVED : INCIDENT_STATUS.OPEN,
  }
}

/** Active (enabled, non-archived) monitors with derived fields. */
export function listMonitorDtos(dataset) {
  const checksByMonitor = groupChecksByMonitor(dataset.checks)
  return dataset.monitors
    .filter((monitor) => !monitor.archivedAt)
    .map((monitor) => toMonitorDto(monitor, checksByMonitor.get(monitor.id), dataset.generatedAt))
}

export function listIncidentDtos(dataset) {
  const monitorsById = new Map(dataset.monitors.map((monitor) => [monitor.id, monitor]))
  return [...dataset.incidents]
    .sort(compareByTimeDesc('openedAt'))
    .map((incident) => toIncidentDto(incident, monitorsById))
}

/** Builds the `GET /dashboard/summary` response shape (docs/API_CONTRACT.md). */
export function buildDashboardSummary(dataset, range) {
  const now = dataset.generatedAt
  const activeMonitors = listMonitorDtos(dataset).filter(isActiveMonitor)
  const activeIds = new Set(activeMonitors.map((monitor) => monitor.id))
  const checksInRange = filterChecksInRange(
    dataset.checks.filter((check) => activeIds.has(check.monitorId)),
    range,
    now,
  )
  const metrics = computeCheckMetrics(checksInRange)
  const countStatus = (status) =>
    activeMonitors.filter((monitor) => monitor.currentStatus === status).length

  const rangeStart = toMs(now) - getTimeRange(range).durationMs
  const recentIncidents = listIncidentDtos(dataset)
    .filter((incident) => activeIds.has(incident.monitorId))
    .filter((incident) => !incident.resolvedAt || toMs(incident.resolvedAt) >= rangeStart)
    .slice(0, RECENT_INCIDENTS_LIMIT)
    .map(({ cause: _cause, ...incident }) => incident)

  return {
    range: getTimeRange(range).value,
    generatedAt: now,
    dataMode: dataset.dataMode,
    kpis: {
      totalMonitors: activeMonitors.length,
      upCount: countStatus(MONITOR_STATUS.UP),
      degradedCount: countStatus(MONITOR_STATUS.DEGRADED),
      downCount: countStatus(MONITOR_STATUS.DOWN),
      unknownCount: countStatus(MONITOR_STATUS.UNKNOWN),
      availabilityPercent: metrics.availabilityPercent,
      errorRatePercent: metrics.errorRatePercent,
      avgResponseTimeMs: metrics.avgResponseTimeMs,
      p95ResponseTimeMs: metrics.p95ResponseTimeMs,
    },
    trend: buildTrend(checksInRange, range, now),
    recentIncidents,
  }
}
