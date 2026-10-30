import { afterEach, describe, expect, it, vi } from 'vitest'
import { resolveConfig } from './config.js'

describe('resolveConfig', () => {
  afterEach(() => vi.restoreAllMocks())

  it('defaults to mock data source and /api/v1', () => {
    expect(resolveConfig({})).toEqual({ dataSource: 'mock', apiBaseUrl: '/api/v1' })
  })

  it('falls back to mock (with a warning) for unsupported data sources', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    expect(resolveConfig({ VITE_DATA_SOURCE: 'api' }).dataSource).toBe('mock')
    expect(warn).toHaveBeenCalledOnce()
  })
})
