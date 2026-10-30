import { formatMs } from '../../lib/formatters.js'

/** Plain-language text alternative for the response-time chart (accessibility). */
export function summarizeTrend(trend) {
  const averages = trend.map((point) => point.avgResponseTimeMs).filter((value) => value !== null)
  const p95s = trend.map((point) => point.p95ResponseTimeMs).filter((value) => value !== null)

  if (averages.length === 0) return 'No successful checks in this period, so no response time data.'

  const gaps = trend.length - averages.length
  const parts = [
    `Average response time ranged from ${formatMs(Math.min(...averages))} to ${formatMs(Math.max(...averages))} across ${trend.length} periods`,
    `P95 peaked at ${formatMs(Math.max(...p95s))}`,
  ]
  if (gaps > 0) parts.push(`${gaps} period${gaps === 1 ? '' : 's'} had no successful checks`)
  return `${parts.join('; ')}.`
}
