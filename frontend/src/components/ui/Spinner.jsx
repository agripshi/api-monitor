import { cx } from '../../lib/cx.js'
import styles from './Spinner.module.css'

/** Animated loading indicator. Use `decorative` when surrounding text already says "loading". */
export function Spinner({ size = 'md', label = 'Loading', decorative = false }) {
  return (
    <span
      className={cx(styles.spinner, styles[size])}
      role={decorative ? undefined : 'status'}
      aria-hidden={decorative || undefined}
    >
      {!decorative && <span className="visually-hidden">{label}</span>}
    </span>
  )
}
