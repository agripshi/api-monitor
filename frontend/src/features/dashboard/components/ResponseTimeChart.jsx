import { lazy, Suspense } from 'react'
import { ChartContainer, Skeleton } from '../../../components/ui'
import { formatBucketLabel, formatBucketTooltip } from '../../../lib/formatters.js'
import { summarizeTrend } from '../trendSummary.js'

// Code splitting: Recharts is downloaded only when this chart is first rendered.
const ResponseTimeLineChart = lazy(() => import('./ResponseTimeLineChart.jsx'))

/** Response-time trend card: title + text summary render immediately, the chart lazily. */
export function ResponseTimeChart({ trend, range, rangeDescription }) {
  const data = trend.map((point) => ({
    ...point,
    label: formatBucketLabel(point.timestamp, range),
    tooltipLabel: formatBucketTooltip(point.timestamp, range),
  }))
  const granularity = range === '7d' ? 'daily buckets, UTC days' : 'hourly buckets'

  return (
    <ChartContainer
      title="Response time"
      description={`Successful checks, ${rangeDescription} (${granularity})`}
      summary={summarizeTrend(trend)}
    >
      <Suspense fallback={<Skeleton height="100%" />}>
        <ResponseTimeLineChart data={data} />
      </Suspense>
    </ChartContainer>
  )
}
