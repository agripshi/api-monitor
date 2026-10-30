import { describe, expect, it, vi } from 'vitest'
import { getDemoDataset } from './demoStore.js'
import { mockAdapter } from './mockAdapter.js'

vi.mock('../../lib/config.js', () => ({
  config: { dataSource: 'mock', apiBaseUrl: '/api/v1', mockLatencyMs: 0, mockFailureRate: 0 },
}))

const { monitors } = mockAdapter
const body = { name: 'New API', targetUrl: 'https://example.com/health' }

describe('mock monitor writes', () => {
  it('creates a SIMULATED monitor with defaults and lists it', async () => {
    const created = await monitors.create(body)
    expect(created).toMatchObject({
      name: 'New API',
      mode: 'SIMULATED',
      enabled: true,
      intervalSeconds: 300,
      currentStatus: 'UNKNOWN',
    })
    expect((await monitors.getById(created.id)).name).toBe('New API')
    expect((await monitors.list({ size: 50 })).items.map((item) => item.id)).toContain(created.id)
  })

  it('rejects invalid data with 400 and field errors', async () => {
    await expect(monitors.create({ name: 'x', targetUrl: 'http://a.com' })).rejects.toMatchObject({
      status: 400,
      fieldErrors: { name: expect.any(String), targetUrl: expect.any(String) },
    })
  })

  it('rejects unknown fields and non-simulated modes', async () => {
    await expect(monitors.create({ ...body, owner: 'me' })).rejects.toMatchObject({
      status: 400,
      fieldErrors: { owner: expect.any(String) },
    })
    await expect(monitors.create({ ...body, mode: 'REAL' })).rejects.toMatchObject({ status: 422 })
  })

  it('patches only the given fields and re-validates the merged result', async () => {
    const { id, timeoutMs } = getDemoDataset().monitors[0]
    const updated = await monitors.update(id, { name: 'Renamed' })
    expect(updated).toMatchObject({ name: 'Renamed', timeoutMs })
    await expect(monitors.update(id, { degradedThresholdMs: timeoutMs + 1 })).rejects.toMatchObject(
      {
        status: 400,
        fieldErrors: { timeoutMs: expect.any(String) },
      },
    )
    await expect(monitors.update(id, { mode: 'SIMULATED' })).rejects.toMatchObject({ status: 400 })
  })

  it('archives (soft delete): monitor and checks answer 404, incidents are kept', async () => {
    const { id } = getDemoDataset().monitors[0]
    const before = (await mockAdapter.incidents.list({ size: 100 })).totalElements
    await monitors.archive(id)
    await expect(monitors.getById(id)).rejects.toMatchObject({ status: 404 })
    await expect(monitors.listChecks(id)).rejects.toMatchObject({ status: 404 })
    await expect(monitors.update(id, { name: 'Abc' })).rejects.toMatchObject({ status: 404 })
    expect((await monitors.list({ size: 50 })).items.map((item) => item.id)).not.toContain(id)
    expect((await mockAdapter.incidents.list({ size: 100 })).totalElements).toBe(before)
  })

  it('lists checks newest first, honouring limit', async () => {
    const { id } = getDemoDataset().monitors[0]
    const checks = await monitors.listChecks(id, { range: '24h', limit: 5 })
    expect(checks).toHaveLength(5)
    const times = checks.map((check) => new Date(check.checkedAt).getTime())
    expect(times).toEqual([...times].sort((a, b) => b - a))
    await expect(monitors.listChecks(id, { limit: 501 })).rejects.toMatchObject({ status: 400 })
    await expect(monitors.listChecks(id, { limit: 0 })).rejects.toMatchObject({ status: 400 })
  })
})
