import { describe, expect, it, vi } from 'vitest'
import { config } from '../../lib/config.js'
import { mockAdapter } from './mockAdapter.js'

// Replace the frozen config with a mutable one, so each test can tune latency/failures.
vi.mock('../../lib/config.js', () => ({
  config: { dataSource: 'mock', apiBaseUrl: '/api/v1', mockLatencyMs: 0, mockFailureRate: 0 },
}))

describe('mockAdapter', () => {
  it('returns plain JSON data (a copy, never the stored objects)', async () => {
    const first = await mockAdapter.monitors.list()
    first.items[0].name = 'changed'
    const second = await mockAdapter.monitors.list()
    expect(second.items[0].name).not.toBe('changed')
  })

  it('rejects unknown monitor ids with a 404 ApiError', async () => {
    await expect(mockAdapter.monitors.getById('missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
    })
  })

  it('simulates failures with VITE_MOCK_FAILURE_RATE', async () => {
    config.mockFailureRate = 1
    try {
      await expect(mockAdapter.incidents.list()).rejects.toMatchObject({ status: 503 })
    } finally {
      config.mockFailureRate = 0
    }
  })

  it('simulates latency and can be cancelled through the AbortSignal', async () => {
    config.mockLatencyMs = 10_000
    try {
      const controller = new AbortController()
      const pending = mockAdapter.dashboard.getSummary(
        { range: '24h' },
        { signal: controller.signal },
      )
      controller.abort()
      await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    } finally {
      config.mockLatencyMs = 0
    }
  })
})
