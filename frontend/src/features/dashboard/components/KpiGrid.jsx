import { formatCount, formatMs, formatPercent } from '../../../lib/formatters.js'
import { KpiCard } from './KpiCard.jsx'
import styles from './KpiGrid.module.css'

/**
 * Maps the `kpis` object of the dashboard summary to KPI cards.
 * Null metrics (no checks in range) render "N/A", never a fake 0.
 */
export function KpiGrid({ kpis, rangeDescription }) {
  const cards = [
    {
      key: 'total',
      label: 'Active monitors',
      value: formatCount(kpis.totalMonitors),
      hint: `${formatCount(kpis.unknownCount)} unknown`,
      tone: 'info',
    },
    { key: 'up', label: 'Up', value: formatCount(kpis.upCount), tone: 'success' },
    { key: 'degraded', label: 'Degraded', value: formatCount(kpis.degradedCount), tone: 'warning' },
    { key: 'down', label: 'Down', value: formatCount(kpis.downCount), tone: 'danger' },
    {
      key: 'availability',
      label: 'Availability',
      value: formatPercent(kpis.availabilityPercent),
      hint: `Check-based estimate, ${rangeDescription}`,
    },
    {
      key: 'errorRate',
      label: 'Error rate',
      value: formatPercent(kpis.errorRatePercent),
      hint: 'Failed checks',
    },
    {
      key: 'avg',
      label: 'Avg response',
      value: formatMs(kpis.avgResponseTimeMs),
      hint: 'Successful checks',
    },
    {
      key: 'p95',
      label: 'P95 response',
      value: formatMs(kpis.p95ResponseTimeMs),
      hint: 'Successful checks',
    },
  ]

  return (
    <section aria-label="Key indicators">
      <dl className={styles.grid}>
        {cards.map(({ key, ...card }) => (
          <KpiCard key={key} {...card} />
        ))}
      </dl>
    </section>
  )
}
