import { describe, expect, it } from 'vitest'
import { summarizeTrend } from './trendSummary.js'

const point = (avg, p95) => ({ avgResponseTimeMs: avg, p95ResponseTimeMs: p95 })

describe('summarizeTrend', () => {
  it('describes range, peak and gaps', () => {
    const text = summarizeTrend([point(100, 200), point(null, null), point(300, 900)])
    expect(text).toMatch(/from 100 ms to 300 ms across 3 periods/)
    expect(text).toMatch(/P95 peaked at 900 ms/)
    expect(text).toMatch(/1 period had no successful checks/)
  })

  it('handles a period without successful checks', () => {
    expect(summarizeTrend([point(null, null)])).toMatch(/No successful checks/)
  })
})
