// Deterministic SIMULATED demo dataset. No network request is ever made to `targetUrl`:
// URLs are display-only metadata (spec §9). Timestamps are relative to `now`.

import { MONITOR_STATUS } from '../../lib/status.js'
import { createRandom, createUuidFactory } from './random.js'
import { classifySuccessfulCheck, deriveIncidents } from './domain.js'

export const DEMO_SEED = 20261030

const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const HISTORY_MS = 7 * DAY_MS
const DENSE_WINDOW_MS = DAY_MS // last 24h at the monitor interval, older history hourly

// Scenario windows are expressed in hours before `now`: [fromHoursAgo, toHoursAgo).
const MONITOR_BLUEPRINTS = [
  {
    name: 'Payments API',
    description: 'Demo payments gateway',
    targetUrl: 'https://payments.example.com/health',
    baseLatencyMs: 180,
    outages: [{ fromHoursAgo: 99, toHoursAgo: 97, errorCode: 'HTTP_ERROR', httpStatusCode: 503 }],
  },
  {
    name: 'Auth Service',
    description: 'Token issuing and session validation',
    targetUrl: 'https://auth.example.com/health',
    baseLatencyMs: 120,
  },
  {
    name: 'Search API',
    description: 'Full-text product search',
    targetUrl: 'https://search.example.com/health',
    baseLatencyMs: 420,
    slowWindows: [{ fromHoursAgo: 3, toHoursAgo: 0, latencyMs: 1150 }],
  },
  {
    name: 'Orders API',
    description: 'Order placement and tracking',
    targetUrl: 'https://orders.example.com/health',
    baseLatencyMs: 260,
    outages: [{ fromHoursAgo: 2.5, toHoursAgo: 0, errorCode: 'TIMEOUT' }],
  },
  {
    name: 'Notifications API',
    description: 'Email and push notification fan-out',
    targetUrl: 'https://notifications.example.com/health',
    baseLatencyMs: 300,
    outages: [{ fromHoursAgo: 20, toHoursAgo: 18, errorCode: 'HTTP_ERROR', httpStatusCode: 429 }],
  },
  {
    name: 'Legacy Reports API',
    description: 'Nightly reporting service (checks currently stale)',
    targetUrl: 'https://reports.example.com/health',
    baseLatencyMs: 650,
    degradedThresholdMs: 1500,
    timeoutMs: 5000,
    intervalSeconds: 600,
    stoppedHoursAgo: 6,
  },
  {
    name: 'Inventory API',
    description: 'Paused monitor, excluded from dashboard totals',
    targetUrl: 'https://inventory.example.com/health',
    baseLatencyMs: 200,
    enabled: false,
    stoppedHoursAgo: 48,
  },
]

const inWindow = (agoMs, windows = []) =>
  windows.find((w) => agoMs < w.fromHoursAgo * HOUR_MS && agoMs >= w.toHoursAgo * HOUR_MS)

function buildMonitor(blueprint, index, uuid, now) {
  const createdAt = new Date(now - 10 * DAY_MS + index * HOUR_MS).toISOString()
  return {
    id: uuid(),
    name: blueprint.name,
    description: blueprint.description ?? null,
    targetUrl: blueprint.targetUrl,
    mode: 'SIMULATED',
    enabled: blueprint.enabled ?? true,
    degradedThresholdMs: blueprint.degradedThresholdMs ?? 800,
    timeoutMs: blueprint.timeoutMs ?? 3000,
    intervalSeconds: blueprint.intervalSeconds ?? 300,
    createdAt,
    updatedAt: createdAt,
    archivedAt: null,
  }
}

function simulateCheck(monitor, blueprint, agoMs, random) {
  const outage = inWindow(agoMs, blueprint.outages)
  if (outage) {
    const isTimeout = outage.errorCode === 'TIMEOUT'
    return {
      status: MONITOR_STATUS.DOWN,
      responseTimeMs: isTimeout
        ? null
        : Math.round(blueprint.baseLatencyMs * (0.6 + random() * 0.3)),
      httpStatusCode: isTimeout ? null : outage.httpStatusCode,
      errorCode: outage.errorCode,
    }
  }

  const slow = inWindow(agoMs, blueprint.slowWindows)
  let responseTimeMs = Math.round(blueprint.baseLatencyMs * (0.75 + random() * 0.5))
  if (slow) {
    responseTimeMs = Math.round(slow.latencyMs * (0.9 + random() * 0.2))
  } else if (agoMs > HOUR_MS && random() < 0.02) {
    // Rare latency spike in history (never in the last hour, so current status stays stable).
    responseTimeMs = Math.round(monitor.degradedThresholdMs * (1.05 + random() * 0.4))
  }

  return {
    status: classifySuccessfulCheck(responseTimeMs, monitor.degradedThresholdMs),
    responseTimeMs,
    httpStatusCode: 200,
    errorCode: null,
  }
}

function buildChecks(monitor, blueprint, index, uuid, random, now) {
  const checks = []
  const intervalMs = monitor.intervalSeconds * 1000
  let agoMs = (blueprint.stoppedHoursAgo ?? 0) * HOUR_MS + 20_000 + index * 37_000

  while (agoMs <= HISTORY_MS) {
    checks.push({
      id: uuid(),
      monitorId: monitor.id,
      checkedAt: new Date(now - agoMs).toISOString(),
      ...simulateCheck(monitor, blueprint, agoMs, random),
      source: 'SIMULATED',
    })
    agoMs += agoMs < DENSE_WINDOW_MS ? intervalMs : HOUR_MS
  }
  return checks
}

/**
 * Creates the full demo dataset (monitors, check results, incidents).
 * @param {{ now?: Date | string | number, seed?: number }} options
 */
export function createDemoDataset({ now = new Date(), seed = DEMO_SEED } = {}) {
  const nowMs = new Date(now).getTime()
  const random = createRandom(seed)
  const uuid = createUuidFactory(random)

  const monitors = []
  const checks = []
  const incidents = []

  MONITOR_BLUEPRINTS.forEach((blueprint, index) => {
    const monitor = buildMonitor(blueprint, index, uuid, nowMs)
    const monitorChecks = buildChecks(monitor, blueprint, index, uuid, random, nowMs)
    const chronological = [...monitorChecks].reverse()

    monitors.push(monitor)
    checks.push(...monitorChecks)
    incidents.push(...deriveIncidents(monitor, chronological, uuid))
  })

  return {
    generatedAt: new Date(nowMs).toISOString(),
    dataMode: 'SIMULATED',
    monitors,
    checks,
    incidents,
  }
}
