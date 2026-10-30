import { formatCount } from '../../lib/formatters.js'
import { Button } from './Button.jsx'
import { Icon } from './Icon.jsx'
import styles from './Pagination.module.css'

/**
 * Previous/next pagination for a Page<T> envelope.
 * `page` is 1-based (what users read); the API is 0-based, the caller converts.
 * The summary is aria-live so screen readers hear the new range after a page change.
 */
export function Pagination({ page, totalPages, totalElements, pageSize, onPageChange, label }) {
  const first = totalElements === 0 ? 0 : (page - 1) * pageSize + 1
  const last = Math.min(page * pageSize, totalElements)

  return (
    <nav className={styles.pagination} aria-label={label}>
      <p className={styles.summary} aria-live="polite">
        Showing {formatCount(first)}–{formatCount(last)} of {formatCount(totalElements)}
      </p>
      <div className={styles.controls}>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="arrowLeft" size={16} />}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <span className={styles.position}>
          Page {page} of {Math.max(totalPages, 1)}
        </span>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  )
}
