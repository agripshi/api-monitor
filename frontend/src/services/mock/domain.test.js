import { describe, expect, it } from 'vitest'
import {
  buildDashboardSummary,
  buildTrend,
  compareByTimeDesc,
  computeCheckMetrics,
  computeCurrentStatus,
  deriveIncidents,
  filterChecksInRange,
  nearestRankPercentile,
} from './domain.js'

const NOW = '2026-10-30T12:00:00.000Z'
const monitor = { id: 'm1', intervalSeconds: 300, timeoutMs: 3000 }

let sequence = 0
const check = (status, minutesAgo, responseTimeMs = 100, extra = {}) => ({
  id: `c${(sequence += 1)}`,
  monitorId: 'm1',
  checkedAt: new Date(Date.parse(NOW) - minutesAgo * 60_000).toISOString(),
  status,
  responseTimeMs: status === 'DOWN' ? null : responseTimeMs,
  httpStatusCode: status === 'DOWN' ? null : 200,
  errorCode: status === 'DOWN' ? 'TIMEOUT' : null,
  source: 'SIMULATED',
  ...extra,
})

describe('computeCurrentStatus', () => {
  it('is UNKNOWN when the monitor was never checked', () => {
    expect(computeCurrentStatus(monitor, null, NOW)).toBe('UNKNOWN')
  })

  it('returns the last check status while it is fresh', () => {
    expect(computeCurrentStatus(monitor, check('DEGRADED', 5), NOW)).toBe('DEGRADED')
  })

  it('becomes UNKNOWN when the last check is older than 3 × interval', () => {
    expect(computeCurrentStatus(monitor, check('UP', 15), NOW)).toBe('UP') // exactly 3 × 5 min
    expect(computeCurrentStatus(monitor, check('UP', 16), NOW)).toBe('UNKNOWN')
  })
})

describe('nearestRankPercentile', () => {
  it('uses sorted[ceil(p * N) - 1]', () => {
    const values = Array.from({ length: 20 }, (_, i) => (i + 1) * 10) // 10..200
    expect(nearestRankPercentile(values, 0.95)).toBe(190)
    expect(nearestRankPercentile([42], 0.95)).toBe(42)
    expect(nearestRankPercentile([], 0.95)).toBeNull()
  })
})

describe('computeCheckMetrics', () => {
  it('returns null metrics (not zeros) when there are no checks', () => {
    expect(computeCheckMetrics([])).toMatchObject({
      availabilityPercent: null,
      errorRatePercent: null,
      avgResponseTimeMs: null,
      p95ResponseTimeMs: null,
    })
  })

  it('counts DEGRADED as available and excludes DOWN from latency stats', () => {
    const metrics = computeCheckMetrics([
      check('UP', 1, 100),
      check('DEGRADED', 2, 900),
      check('DOWN', 3),
      check('UP', 4, 200),
    ])
    expect(metrics.availabilityPercent).toBe(75)
    expect(metrics.errorRatePercent).toBe(25)
    expect(metrics.avgResponseTimeMs).toBe(400)
    expect(metrics.p95ResponseTimeMs).toBe(900)
  })
})

describe('filterChecksInRange', () => {
  it('uses an inclusive lower bound and an exclusive upper bound', () => {
    const atLowerBound = check('UP', 24 * 60)
    const justOutside = check('UP', 24 * 60 + 1)
    const atUpperBound = check('UP', 0)
    const result = filterChecksInRange([atLowerBound, justOutside, atUpperBound], '24h', NOW)
    expect(result).toEqual([atLowerBound])
  })
})

describe('buildTrend', () => {
  it('creates hourly UTC buckets with null latency for buckets without successful checks', () => {
    const trend = buildTrend([check('UP', 30, 120), check('DOWN', 90)], '24h', NOW)
    expect(trend).toHaveLength(24)
    expect(trend.at(-1)).toMatchObject({
      timestamp: '2026-10-30T11:00:00.000Z',
      avgResponseTimeMs: 120,
      checkCount: 1,
      downCount: 0,
    })
    expect(trend.at(-2)).toMatchObject({ avgResponseTimeMs: null, checkCount: 1, downCount: 1 })
    expect(trend[0]).toMatchObject({ avgResponseTimeMs: null, checkCount: 0 })
  })

  it('creates daily UTC buckets for 7d (first and last day are partial)', () => {
    const trend = buildTrend([], '7d', NOW)
    expect(trend).toHaveLength(8)
    expect(trend[0].timestamp).toBe('2026-10-23T00:00:00.000Z')
    expect(trend.at(-1).timestamp).toBe('2026-10-30T00:00:00.000Z')
  })
})

describe('deriveIncidents', () => {
  const ids = () => {
    let n = 0
    return () => `i${(n += 1)}`
  }

  it('opens one incident per DOWN streak and resolves it on recovery', () => {
    const checks = [
      check('UP', 50),
      check('DOWN', 40),
      check('DOWN', 30),
      check('DEGRADED', 20),
      check('DOWN', 10),
    ]
    const incidents = deriveIncidents(monitor, checks, ids())
    expect(incidents).toHaveLength(2)
    expect(incidents[0]).toMatchObject({
      openedAt: checks[1].checkedAt,
      resolvedAt: checks[3].checkedAt,
      severity: 'CRITICAL',
      cause: 'Simulated timeout after 3000 ms',
    })
    expect(incidents[1]).toMatchObject({ openedAt: checks[4].checkedAt, resolvedAt: null })
  })

  it('never keeps two open incidents for the same monitor', () => {
    const incidents = deriveIncidents(monitor, [check('DOWN', 3), check('DOWN', 2)], ids())
    expect(incidents.filter((incident) => incident.resolvedAt === null)).toHaveLength(1)
  })

  it('classifies HTTP 4xx failures as WARNING', () => {
    const failure = check('DOWN', 1, null, { errorCode: 'HTTP_ERROR', httpStatusCode: 429 })
    expect(deriveIncidents(monitor, [failure], ids())[0]).toMatchObject({
      severity: 'WARNING',
      cause: 'Simulated HTTP 429 response',
    })
  })
})

describe('compareByTimeDesc', () => {
  it('orders most recent first and breaks ties by id', () => {
    const items = [
      { id: 'b', openedAt: '2026-10-30T10:00:00Z' },
      { id: 'c', openedAt: '2026-10-30T11:00:00Z' },
      { id: 'a', openedAt: '2026-10-30T10:00:00Z' },
    ]
    expect([...items].sort(compareByTimeDesc('openedAt')).map((item) => item.id)).toEqual([
      'c',
      'a',
      'b',
    ])
  })
})

describe('buildDashboardSummary', () => {
  const hoursAgo = (hours) => new Date(Date.parse(NOW) - hours * 3_600_000).toISOString()
  const activeMonitor = { id: 'm1', name: 'Active API', enabled: true, intervalSeconds: 300 }
  const pausedMonitor = { id: 'm2', name: 'Paused API', enabled: false, intervalSeconds: 300 }
  const incident = (id, monitorId, openedHoursAgo, resolvedHoursAgo = null) => ({
    id,
    monitorId,
    title: 'Health check failed',
    severity: 'CRITICAL',
    openedAt: hoursAgo(openedHoursAgo),
    resolvedAt: resolvedHoursAgo === null ? null : hoursAgo(resolvedHoursAgo),
    cause: 'Simulated timeout after 3000 ms',
  })
  const dataset = (incidents, checks = []) => ({
    generatedAt: NOW,
    dataMode: 'SIMULATED',
    monitors: [activeMonitor, pausedMonitor],
    checks,
    incidents,
  })

  it('lists open incidents and those resolved inside the range, without cause', () => {
    const summary = buildDashboardSummary(
      dataset([
        incident('open', 'm1', 2),
        incident('resolved-in-range', 'm1', 10, 9),
        incident('resolved-before-range', 'm1', 30, 25),
      ]),
      '24h',
    )
    expect(summary.recentIncidents.map((item) => item.id)).toEqual(['open', 'resolved-in-range'])
    expect(summary.recentIncidents[0]).toMatchObject({ monitorName: 'Active API', status: 'OPEN' })
    expect(summary.recentIncidents[1].status).toBe('RESOLVED')
    expect(summary.recentIncidents[0]).not.toHaveProperty('cause')
  })

  it('includes older resolved incidents when the range is 7d', () => {
    const summary = buildDashboardSummary(dataset([incident('old', 'm1', 30, 25)]), '7d')
    expect(summary.recentIncidents.map((item) => item.id)).toEqual(['old'])
  })

  it('ignores incidents and checks of inactive monitors', () => {
    const pausedCheck = { ...check('DOWN', 10), monitorId: 'm2' }
    const summary = buildDashboardSummary(
      dataset([incident('paused', 'm2', 1)], [check('UP', 10), pausedCheck]),
      '24h',
    )
    expect(summary.recentIncidents).toEqual([])
    expect(summary.kpis).toMatchObject({ totalMonitors: 1, upCount: 1, errorRatePercent: 0 })
  })

  it('returns at most 5 recent incidents, most recent first', () => {
    const many = [1, 2, 3, 4, 5, 6].map((hours) => incident(`i${hours}`, 'm1', hours, hours - 0.5))
    const summary = buildDashboardSummary(dataset(many), '24h')
    expect(summary.recentIncidents.map((item) => item.id)).toEqual(['i1', 'i2', 'i3', 'i4', 'i5'])
  })

  it('returns null metrics (not zeros) when there are no checks', () => {
    const { kpis } = buildDashboardSummary(dataset([]), '24h')
    expect(kpis).toMatchObject({
      totalMonitors: 1,
      unknownCount: 1,
      availabilityPercent: null,
      errorRatePercent: null,
      avgResponseTimeMs: null,
      p95ResponseTimeMs: null,
    })
  })
})
