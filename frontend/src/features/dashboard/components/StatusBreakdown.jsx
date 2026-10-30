import { StatusBadge } from '../../../components/ui'
import { formatCount, formatPercent } from '../../../lib/formatters.js'
import { MONITOR_STATUS_ORDER, getMonitorStatusMeta } from '../../../lib/status.js'
import styles from './StatusBreakdown.module.css'

const COUNT_FIELD = {
  UP: 'upCount',
  DEGRADED: 'degradedCount',
  DOWN: 'downCount',
  UNKNOWN: 'unknownCount',
}

/** Current status distribution of active monitors (text + proportional bar). */
export function StatusBreakdown({ kpis }) {
  const total = kpis.totalMonitors

  return (
    <ul className={styles.list}>
      {MONITOR_STATUS_ORDER.map((status) => {
        const count = kpis[COUNT_FIELD[status]]
        const share = total > 0 ? (count / total) * 100 : 0
        return (
          <li key={status} className={styles.item}>
            <div className={styles.row}>
              <StatusBadge status={status} />
              <span className={styles.count}>
                {formatCount(count)}
                <span className={styles.share}>
                  {' '}
                  ({total > 0 ? formatPercent(share, { fractionDigits: 0 }) : 'N/A'})
                </span>
              </span>
            </div>
            <span className={styles.track} aria-hidden="true">
              <span
                className={styles.bar}
                data-tone={getMonitorStatusMeta(status).tone}
                style={{ width: `${share}%` }}
              />
            </span>
          </li>
        )
      })}
    </ul>
  )
}
