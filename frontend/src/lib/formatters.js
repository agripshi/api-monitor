// Stable, null-safe formatting helpers.
// Rule from the spec: missing telemetry is shown as "N/A", never as a fabricated 0.

export const NOT_AVAILABLE = 'N/A'

const isMissing = (value) => value === null || value === undefined || Number.isNaN(value)

export function formatPercent(value, { fractionDigits = 1, locale } = {}) {
  if (isMissing(value)) return NOT_AVAILABLE
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value)
  return `${formatted}%`
}

export function formatMs(value, { locale } = {}) {
  if (isMissing(value)) return NOT_AVAILABLE
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)} ms`
}

export function formatCount(value, { locale } = {}) {
  if (isMissing(value)) return NOT_AVAILABLE
  return new Intl.NumberFormat(locale).format(value)
}

/** Absolute date/time in the browser locale, with the time zone shown to avoid ambiguity. */
export function formatDateTime(iso, { locale, timeZone } = {}) {
  if (!iso) return NOT_AVAILABLE
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso))
}

const RELATIVE_UNITS = [
  ['day', 86_400_000],
  ['hour', 3_600_000],
  ['minute', 60_000],
]

/** "5 minutes ago" style label; `now` is injectable for deterministic tests. */
export function formatRelativeTime(iso, { now = new Date(), locale } = {}) {
  if (!iso) return NOT_AVAILABLE
  const diffMs = new Date(iso).getTime() - new Date(now).getTime()
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  for (const [unit, unitMs] of RELATIVE_UNITS) {
    if (Math.abs(diffMs) >= unitMs) return rtf.format(Math.round(diffMs / unitMs), unit)
  }
  return 'just now'
}

/**
 * Short axis label for chart buckets: local hour for 24h ranges, UTC day for 7d ranges
 * (daily buckets are UTC days, so a local date would shift by one day west of UTC).
 */
export function formatBucketLabel(iso, range, { locale, timeZone } = {}) {
  const options =
    range === '7d'
      ? { month: 'short', day: 'numeric', timeZone: 'UTC' }
      : { hour: '2-digit', minute: '2-digit', timeZone }
  return new Intl.DateTimeFormat(locale, options).format(new Date(iso))
}

/** Unambiguous tooltip label for a trend bucket (includes the date; 7d says it is a UTC day). */
export function formatBucketTooltip(iso, range, { locale, timeZone } = {}) {
  if (range === '7d') return `${formatBucketLabel(iso, range, { locale })} (UTC day)`
  return formatDateTime(iso, { locale, timeZone })
}
