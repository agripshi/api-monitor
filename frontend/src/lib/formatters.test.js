import { describe, expect, it } from 'vitest'
import {
  NOT_AVAILABLE,
  formatBucketLabel,
  formatBucketTooltip,
  formatCount,
  formatDateTime,
  formatMs,
  formatPercent,
  formatRelativeTime,
} from './formatters.js'

const locale = 'en-US'

describe('formatters', () => {
  it.each([null, undefined, Number.NaN])('renders missing value %s as N/A, never 0', (value) => {
    expect(formatPercent(value)).toBe(NOT_AVAILABLE)
    expect(formatMs(value)).toBe(NOT_AVAILABLE)
    expect(formatCount(value)).toBe(NOT_AVAILABLE)
  })

  it('formats real zero values as zero', () => {
    expect(formatPercent(0, { locale })).toBe('0.0%')
    expect(formatMs(0, { locale })).toBe('0 ms')
  })

  it('formats percentages and milliseconds', () => {
    expect(formatPercent(98.14, { locale })).toBe('98.1%')
    expect(formatPercent(50, { locale, fractionDigits: 0 })).toBe('50%')
    expect(formatMs(1234.6, { locale })).toBe('1,235 ms')
  })

  it('formats dates in the requested locale and time zone', () => {
    expect(formatDateTime('2026-10-30T12:00:00Z', { locale, timeZone: 'UTC' })).toBe(
      'Oct 30, 2026, 12:00 PM',
    )
    expect(formatDateTime(null)).toBe(NOT_AVAILABLE)
  })

  it('formats relative times against an injected "now"', () => {
    const now = '2026-10-30T12:00:00Z'
    expect(formatRelativeTime('2026-10-30T11:55:00Z', { now, locale })).toBe('5 minutes ago')
    expect(formatRelativeTime('2026-10-30T09:00:00Z', { now, locale })).toBe('3 hours ago')
    expect(formatRelativeTime('2026-10-28T12:00:00Z', { now, locale })).toBe('2 days ago')
    expect(formatRelativeTime('2026-10-30T11:59:50Z', { now, locale })).toBe('just now')
  })

  it('labels chart buckets by hour (24h) or by UTC day (7d)', () => {
    const iso = '2026-10-30T15:00:00Z'
    expect(formatBucketLabel(iso, '24h', { locale, timeZone: 'UTC' })).toBe('03:00 PM')
    expect(formatBucketLabel(iso, '7d', { locale })).toBe('Oct 30')
  })

  it('keeps 7d labels on the UTC day even west of UTC', () => {
    // Midnight UTC is still the previous evening in New York: the label must not shift.
    const midnightUtc = '2026-10-30T00:00:00Z'
    expect(formatBucketLabel(midnightUtc, '7d', { locale, timeZone: 'America/New_York' })).toBe(
      'Oct 30',
    )
    expect(formatBucketTooltip(midnightUtc, '7d', { locale })).toBe('Oct 30 (UTC day)')
    expect(formatBucketTooltip(midnightUtc, '24h', { locale, timeZone: 'UTC' })).toBe(
      'Oct 30, 2026, 12:00 AM',
    )
  })
})
