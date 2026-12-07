// @vitest-environment node
// Opt-in contract test against a RUNNING backend (not part of the normal test run):
//   $env:VITE_API_BASE_URL='http://localhost:8080/api/v1'; npx vitest run src/services/api/liveApi.test.js
// It checks that the real REST responses have the shapes the UI relies on (docs/API_CONTRACT.md).

import { describe, expect, it } from 'vitest'
import { http, passthrough } from 'msw'
import { beforeEach } from 'vitest'
import { server } from '../../test/mswServer.js'
import { apiAdapter } from './apiAdapter.js'
import { ApiError } from '../apiError.js'
import { mockAdapter } from '../mock/mockAdapter.js'

const live = Boolean(import.meta.env.VITE_API_BASE_URL?.startsWith('http'))

// The global MSW server rejects unhandled requests; let these ones reach the real backend.
beforeEach(() => server.use(http.all('http://localhost:8080/*', () => passthrough())))

const keysOf = (value) =>
  Object.keys(value)
    .filter((key) => key !== 'archivedAt')
    .sort() // mock-only persistence field

describe.skipIf(!live)('live REST API', () => {
  it('returns the same monitor and dashboard fields as the mock adapter', async () => {
    const [realList, mockList] = await Promise.all([
      apiAdapter.monitors.list({ size: 5 }),
      mockAdapter.monitors.list({ size: 5 }),
    ])
    expect(keysOf(realList)).toEqual(keysOf(mockList))
    expect(keysOf(realList.items[0])).toEqual(keysOf(mockList.items[0]))

    const [realSummary, mockSummary] = await Promise.all([
      apiAdapter.dashboard.getSummary({ range: '24h' }),
      mockAdapter.dashboard.getSummary({ range: '24h' }),
    ])
    expect(keysOf(realSummary)).toEqual(keysOf(mockSummary))
    expect(keysOf(realSummary.kpis)).toEqual(keysOf(mockSummary.kpis))
    expect(keysOf(realSummary.trend[0])).toEqual(keysOf(mockSummary.trend[0]))
    expect(realSummary.dataMode).toBe('SIMULATED')

    const realIncidents = await apiAdapter.incidents.list({ size: 5 })
    const mockIncidents = await mockAdapter.incidents.list({ size: 5 })
    expect(keysOf(realIncidents.items[0])).toEqual(keysOf(mockIncidents.items[0]))
  })

  it('persists create, update and archive, and maps errors to ApiError', async () => {
    const created = await apiAdapter.monitors.create({
      name: 'Live contract test',
      targetUrl: 'https://live-test.example.com/health',
    })
    expect(created.currentStatus).toBe('UNKNOWN')

    await apiAdapter.monitors.update(created.id, { name: 'Live contract test v2' })
    expect((await apiAdapter.monitors.getById(created.id)).name).toBe('Live contract test v2')

    const invalid = await apiAdapter.monitors.update(created.id, { name: 'a' }).catch((e) => e)
    expect(invalid).toBeInstanceOf(ApiError)
    expect(invalid.status).toBe(400)
    expect(invalid.fieldErrors.name).toMatch(/between 3 and 100/)

    await apiAdapter.monitors.archive(created.id)
    const missing = await apiAdapter.monitors.getById(created.id).catch((e) => e)
    expect(missing.status).toBe(404)
  })

  it('runs a simulated check with the mock adapter shape, and refuses a paused monitor', async () => {
    const created = await apiAdapter.monitors.create({
      name: 'Live run-check test',
      targetUrl: 'https://live-test.example.com/health',
    })
    const check = await apiAdapter.monitors.runCheck(created.id)
    expect(check.source).toBe('SIMULATED')
    expect(Object.keys(check).sort()).toEqual(
      Object.keys(await mockAdapter.monitors.runCheck(await mockMonitorId())).sort(),
    )
    expect((await apiAdapter.monitors.listChecks(created.id)).length).toBe(1)

    await apiAdapter.monitors.update(created.id, { enabled: false })
    const refused = await apiAdapter.monitors.runCheck(created.id).catch((e) => e)
    expect(refused.status).toBe(409)
    await apiAdapter.monitors.archive(created.id)
  })
})

async function mockMonitorId() {
  return (await mockAdapter.monitors.list({ enabled: true, size: 1 })).items[0].id
}
