// Supported dashboard time ranges (spec §5.4). Shared by the UI selector and aggregations.

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

export const TIME_RANGES = Object.freeze({
  '24h': {
    value: '24h',
    label: '24h',
    description: 'last 24 hours',
    durationMs: DAY_MS,
    bucketMs: HOUR_MS,
  },
  '7d': {
    value: '7d',
    label: '7d',
    description: 'last 7 days',
    durationMs: 7 * DAY_MS,
    bucketMs: DAY_MS,
  },
})

export const DEFAULT_RANGE = '24h'

export const TIME_RANGE_OPTIONS = Object.values(TIME_RANGES).map(({ value, label }) => ({
  value,
  label,
}))

export function getTimeRange(range) {
  return TIME_RANGES[range] ?? TIME_RANGES[DEFAULT_RANGE]
}
