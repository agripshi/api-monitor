import { cx } from '../../lib/cx.js'
import { Icon } from './Icon.jsx'
import styles from './Alert.module.css'

/**
 * Inline message inside a page (unlike ErrorState, it does not replace the content).
 * Warnings/errors use role="alert" so assistive technologies announce them immediately.
 */
export function Alert({ tone = 'info', action, className, children }) {
  const isUrgent = tone === 'warning' || tone === 'danger'
  return (
    <div className={cx(styles.alert, styles[tone], className)} role={isUrgent ? 'alert' : 'status'}>
      <Icon name={isUrgent ? 'incidents' : 'info'} size={16} />
      <p className={styles.message}>{children}</p>
      {action}
    </div>
  )
}
