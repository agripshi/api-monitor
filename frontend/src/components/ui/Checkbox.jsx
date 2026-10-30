import { useId } from 'react'
import { cx } from '../../lib/cx.js'
import styles from './Field.module.css'

/** Labelled native checkbox with an optional hint (e.g. what "enabled" means). */
export function Checkbox({ label, hint, id, className, ...rest }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = hint ? `${inputId}-hint` : undefined

  return (
    <div className={cx(styles.field, className)}>
      <div className={styles.checkboxRow}>
        <input
          id={inputId}
          type="checkbox"
          className={styles.checkbox}
          aria-describedby={hintId}
          {...rest}
        />
        <label htmlFor={inputId} className={styles.label}>
          {label}
        </label>
      </div>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
    </div>
  )
}
