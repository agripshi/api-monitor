import { Button } from './Button.jsx'
import { Icon } from './Icon.jsx'
import styles from './States.module.css'

/**
 * Non-technical error message with an optional retry action.
 * `onRetry` is a callback prop: the parent decides what "retry" means.
 */
export function ErrorState({
  title = 'Something went wrong',
  message = 'The data could not be loaded. Please try again.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div className={styles.state} role="alert">
      <span className={styles.iconDanger}>
        <Icon name="incidents" size={28} />
      </span>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{message}</p>
      {onRetry && (
        <Button variant="secondary" icon={<Icon name="refresh" size={16} />} onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  )
}
