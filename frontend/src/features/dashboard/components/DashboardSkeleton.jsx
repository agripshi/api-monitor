import { Skeleton } from '../../../components/ui'
import styles from './DashboardSkeleton.module.css'
import kpiStyles from './KpiGrid.module.css'

const KPI_PLACEHOLDERS = ['total', 'up', 'degraded', 'down', 'availability', 'error', 'avg', 'p95']

/** Placeholder with the same shape as the dashboard, shown until the first summary arrives. */
export function DashboardSkeleton() {
  return (
    <div role="status" className={styles.skeleton}>
      <span className="visually-hidden">Loading dashboard…</span>
      <div className={kpiStyles.grid}>
        {KPI_PLACEHOLDERS.map((key) => (
          <Skeleton key={key} height="104px" />
        ))}
      </div>
      <Skeleton height="320px" />
    </div>
  )
}
