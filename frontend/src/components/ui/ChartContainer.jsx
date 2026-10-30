import { Card } from './Card.jsx'
import styles from './ChartContainer.module.css'

/**
 * Card wrapper for charts. `summary` is a short text alternative describing the
 * chart (charts are not accessible to screen readers on their own).
 */
export function ChartContainer({ title, description, summary, actions, height = 260, children }) {
  return (
    <Card title={title} description={description} actions={actions}>
      <figure className={styles.figure}>
        <div className={styles.chart} style={{ height }} aria-hidden="true">
          {children}
        </div>
        {summary && <figcaption className={styles.summary}>{summary}</figcaption>}
      </figure>
    </Card>
  )
}
