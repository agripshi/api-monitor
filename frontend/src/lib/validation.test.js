import { describe, expect, it } from 'vitest'
import { MONITOR_DEFAULTS, validateMonitor } from './validation.js'

const valid = { ...MONITOR_DEFAULTS, name: 'Orders API', targetUrl: 'https://example.com/health' }

describe('validateMonitor', () => {
  it('accepts a valid monitor', () => {
    expect(validateMonitor(valid)).toEqual({})
  })

  it('accepts numeric strings coming from form inputs', () => {
    expect(validateMonitor({ ...valid, degradedThresholdMs: '500', timeoutMs: '2000' })).toEqual({})
  })

  it('checks the name length (trimmed)', () => {
    expect(validateMonitor({ name: '  ab ' }).name).toMatch(/between 3 and 100/)
    expect(validateMonitor({ name: 'a'.repeat(101) }).name).toBeDefined()
  })

  it.each(['http://example.com', 'not a url', '', 'ftp://example.com', 'https://'])(
    'rejects target URL %j',
    (targetUrl) => {
      expect(validateMonitor({ targetUrl }).targetUrl).toBeDefined()
    },
  )

  it('rejects credentials inside the URL', () => {
    expect(validateMonitor({ targetUrl: 'https://user:pass@example.com' }).targetUrl).toMatch(
      /credentials/,
    )
  })

  it('enforces threshold and timeout ranges and timeout >= threshold', () => {
    expect(validateMonitor({ degradedThresholdMs: 99 }).degradedThresholdMs).toBeDefined()
    expect(validateMonitor({ timeoutMs: 15_001 }).timeoutMs).toBeDefined()
    expect(validateMonitor({ degradedThresholdMs: 2000, timeoutMs: 1000 }).timeoutMs).toMatch(
      /threshold/i,
    )
  })

  it('only allows the documented intervals and a boolean enabled flag', () => {
    expect(validateMonitor({ intervalSeconds: 120 }).intervalSeconds).toBeDefined()
    expect(validateMonitor({ enabled: 'yes' }).enabled).toBeDefined()
  })

  it('validates only the fields present (PATCH-style partial values)', () => {
    expect(validateMonitor({ description: 'x'.repeat(501) })).toEqual({
      description: expect.any(String),
    })
  })
})
