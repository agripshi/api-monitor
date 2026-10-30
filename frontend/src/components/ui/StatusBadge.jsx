import { getMonitorStatusMeta } from '../../lib/status.js'
import { Badge } from './Badge.jsx'
import styles from './StatusBadge.module.css'

/**
 * The ONLY component that renders a monitor status (UP / DEGRADED / DOWN / UNKNOWN).
 * Status is conveyed by text + symbol, color is only an extra cue.
 */
export function StatusBadge({ status }) {
  const meta = getMonitorStatusMeta(status)
  return (
    <Badge tone={meta.tone} title={meta.description} data-status={status ?? 'UNKNOWN'}>
      <span className={styles.symbol} aria-hidden="true">
        {meta.symbol}
      </span>
      {meta.label}
    </Badge>
  )
}
