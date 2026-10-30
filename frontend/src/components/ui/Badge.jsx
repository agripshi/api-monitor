import { cx } from '../../lib/cx.js'
import styles from './Badge.module.css'

/** Small pill label. `tone` maps to semantic colors: neutral | success | warning | danger | info. */
export function Badge({ tone = 'neutral', className, children, ...rest }) {
  return (
    <span className={cx(styles.badge, styles[tone], className)} {...rest}>
      {children}
    </span>
  )
}
