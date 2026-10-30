import { cx } from '../../../lib/cx.js'
import styles from './KpiCard.module.css'

/** One KPI tile. `value` arrives already formatted (e.g. "98.1%" or "N/A"). */
export function KpiCard({ label, value, hint, tone = 'neutral' }) {
  return (
    <div className={cx(styles.card, styles[tone])}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
      {hint && <dd className={styles.hint}>{hint}</dd>}
    </div>
  )
}
