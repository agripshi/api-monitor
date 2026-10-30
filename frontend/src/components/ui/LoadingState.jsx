import { Spinner } from './Spinner.jsx'
import styles from './States.module.css'

/** Centered loading message; role="status" lets screen readers announce it politely. */
export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className={styles.state} role="status">
      <Spinner decorative />
      <p className={styles.description}>{label}</p>
    </div>
  )
}
