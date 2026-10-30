import { cx } from '../../lib/cx.js'
import styles from './Toolbar.module.css'

/** Horizontal group of list controls (search, filters, sorting) that wraps on small screens. */
export function Toolbar({ label, className, children }) {
  return (
    <div className={cx(styles.toolbar, className)} role="group" aria-label={label}>
      {children}
    </div>
  )
}
