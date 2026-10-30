// Single source of truth for every status-like domain value shown in the UI.
// Pages and components must use these helpers instead of comparing raw strings.

export const MONITOR_STATUS = Object.freeze({
  UP: 'UP',
  DEGRADED: 'DEGRADED',
  DOWN: 'DOWN',
  UNKNOWN: 'UNKNOWN',
})

// `symbol` gives a non-color cue (accessibility: status is never conveyed by color alone).
const MONITOR_STATUS_META = Object.freeze({
  UP: {
    label: 'Up',
    tone: 'success',
    symbol: '✓',
    description: 'Last check succeeded within threshold',
  },
  DEGRADED: {
    label: 'Degraded',
    tone: 'warning',
    symbol: '!',
    description: 'Last check succeeded but was slower than the threshold',
  },
  DOWN: {
    label: 'Down',
    tone: 'danger',
    symbol: '✕',
    description: 'Last check failed or timed out',
  },
  UNKNOWN: {
    label: 'Unknown',
    tone: 'neutral',
    symbol: '?',
    description: 'Never checked or last check is stale',
  },
})

/** Display order used by breakdowns and filters. */
export const MONITOR_STATUS_ORDER = ['UP', 'DEGRADED', 'DOWN', 'UNKNOWN']

export function getMonitorStatusMeta(status) {
  return MONITOR_STATUS_META[status] ?? MONITOR_STATUS_META.UNKNOWN
}

export const INCIDENT_STATUS = Object.freeze({ OPEN: 'OPEN', RESOLVED: 'RESOLVED' })

const INCIDENT_STATUS_META = Object.freeze({
  OPEN: { label: 'Open', tone: 'danger' },
  RESOLVED: { label: 'Resolved', tone: 'neutral' },
})

export function getIncidentStatusMeta(status) {
  return INCIDENT_STATUS_META[status] ?? INCIDENT_STATUS_META.OPEN
}

const SEVERITY_META = Object.freeze({
  CRITICAL: { label: 'Critical', tone: 'danger' },
  WARNING: { label: 'Warning', tone: 'warning' },
})

export function getSeverityMeta(severity) {
  return SEVERITY_META[severity] ?? SEVERITY_META.WARNING
}
