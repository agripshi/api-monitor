import { describe, expect, it } from 'vitest'
import { createDemoDataset } from './demoDataset.js'
import { buildDashboardSummary, listIncidentDtos, listMonitorDtos } from './domain.js'

const NOW = '2026-10-30T12:00:00.000Z'
const dataset = createDemoDataset({ now: NOW })
const activeMonitors = listMonitorDtos(dataset).filter((monitor) => monitor.enabled)

describe('demo dataset', () => {
  it('is deterministic for the same seed and time', () => {
    expect(createDemoDataset({ now: NOW })).toEqual(dataset)
  })

  it('contains 6+ active monitors covering every status', () => {
    expect(activeMonitors.length).toBeGreaterThanOrEqual(6)
    const statuses = new Set(activeMonitors.map((monitor) => monitor.currentStatus))
    expect([...statuses].sort()).toEqual(['DEGRADED', 'DOWN', 'UNKNOWN', 'UP'])
  })

  it('only contains SIMULATED monitors and checks with HTTPS display URLs', () => {
    expect(dataset.monitors.every((monitor) => monitor.mode === 'SIMULATED')).toBe(true)
    expect(dataset.monitors.every((monitor) => monitor.targetUrl.startsWith('https://'))).toBe(true)
    expect(dataset.checks.every((check) => check.source === 'SIMULATED')).toBe(true)
  })

  it('has at least one open and one resolved incident, max one open per monitor', () => {
    const incidents = listIncidentDtos(dataset)
    const open = incidents.filter((incident) => incident.status === 'OPEN')
    expect(open.length).toBeGreaterThanOrEqual(1)
    expect(incidents.some((incident) => incident.status === 'RESOLVED')).toBe(true)
    expect(new Set(open.map((incident) => incident.monitorId)).size).toBe(open.length)
  })

  it('keeps 7 days of history and nothing in the future', () => {
    const times = dataset.checks.map((check) => Date.parse(check.checkedAt))
    expect(Math.max(...times)).toBeLessThan(Date.parse(NOW))
    expect(Math.min(...times)).toBeGreaterThanOrEqual(Date.parse(NOW) - 7 * 86_400_000)
  })
})

describe.each(['24h', '7d'])('dashboard summary (%s)', (range) => {
  const summary = buildDashboardSummary(dataset, range)
  const { kpis } = summary

  it('status counts partition the active monitors', () => {
    expect(kpis.totalMonitors).toBe(activeMonitors.length)
    expect(kpis.upCount + kpis.degradedCount + kpis.downCount + kpis.unknownCount).toBe(
      kpis.totalMonitors,
    )
  })

  it('availability and error rate are complementary', () => {
    expect(kpis.availabilityPercent + kpis.errorRatePercent).toBeCloseTo(100, 0)
  })

  it('trend check counts add up to the checks used for KPIs', () => {
    const trendDown = summary.trend.reduce((sum, point) => sum + point.downCount, 0)
    const trendTotal = summary.trend.reduce((sum, point) => sum + point.checkCount, 0)
    expect((trendDown / trendTotal) * 100).toBeCloseTo(kpis.errorRatePercent, 1)
  })

  it('is labelled as simulated data and lists incidents most recent first', () => {
    expect(summary.dataMode).toBe('SIMULATED')
    const opened = summary.recentIncidents.map((incident) => Date.parse(incident.openedAt))
    expect(opened).toEqual([...opened].sort((a, b) => b - a))
  })
})
