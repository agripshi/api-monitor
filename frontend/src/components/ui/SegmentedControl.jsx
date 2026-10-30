import { cx } from '../../lib/cx.js'
import styles from './SegmentedControl.module.css'

/**
 * Group of mutually exclusive options built on native radio inputs,
 * so keyboard arrows and screen readers work out of the box.
 * Controlled component: the parent owns `value` and receives changes via `onChange`.
 */
export function SegmentedControl({ legend, name, options, value, onChange, className }) {
  return (
    <fieldset className={cx(styles.group, className)}>
      <legend className="visually-hidden">{legend}</legend>
      {options.map((option) => (
        <label key={option.value} className={styles.option}>
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className={styles.input}
          />
          <span className={styles.label}>{option.label}</span>
        </label>
      ))}
    </fieldset>
  )
}
