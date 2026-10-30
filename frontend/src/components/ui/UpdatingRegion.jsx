import { cx } from '../../lib/cx.js'
import styles from './UpdatingRegion.module.css'

/**
 * Wraps content that may be temporarily outdated (e.g. the previous page while the next one
 * loads): dims it and sets aria-busy so assistive technologies know an update is in progress.
 */
export function UpdatingRegion({ isUpdating = false, className, children }) {
  return (
    <div
      className={cx(styles.region, isUpdating && styles.updating, className)}
      aria-busy={isUpdating || undefined}
    >
      {children}
    </div>
  )
}
