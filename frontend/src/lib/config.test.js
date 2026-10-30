import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveConfig } from './config.js'

describe('resolveConfig', () => {
  afterEach(() => vi.restoreAllMocks())

  it('defaults to the mock data source, /api/v1 and no simulated failures', () => {
    expect(resolveConfig({})).toEqual({
      dataSource: 'mock',
      apiBaseUrl: '/api/v1',
      mockLatencyMs: 400,
      mockFailureRate: 0,
    })
  })

  it('accepts the api data source', () => {
    expect(resolveConfig({ VITE_DATA_SOURCE: ' API ' }).dataSource).toBe('api')
  })

  it('falls back to mock (with a warning) for unsupported data sources', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveConfig({ VITE_DATA_SOURCE: 'graphql' }).dataSource).toBe('mock')
    expect(warn).toHaveBeenCalledOnce()
  })

  it('uses no latency in tests and clamps numeric settings', () => {
    expect(resolveConfig({ MODE: 'test' }).mockLatencyMs).toBe(0)
    const clamped = resolveConfig({ VITE_MOCK_LATENCY_MS: '-5', VITE_MOCK_FAILURE_RATE: '3' })
    expect(clamped.mockLatencyMs).toBe(0)
    expect(clamped.mockFailureRate).toBe(1)
    expect(resolveConfig({ VITE_MOCK_FAILURE_RATE: 'abc' }).mockFailureRate).toBe(0)
  })
})
