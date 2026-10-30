import { cx } from '../../lib/cx.js'
import styles from './Skeleton.module.css'

/** Grey placeholder block shown while content loads. Purely decorative. */
export function Skeleton({ width = '100%', height = '1rem', className }) {
  return (
    <span className={cx(styles.skeleton, className)} style={{ width, height }} aria-hidden="true" />
  )
}
