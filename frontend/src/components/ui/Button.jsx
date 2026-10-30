import { Link } from 'react-router'
import { cx } from '../../lib/cx.js'
import styles from './Button.module.css'
import { Spinner } from './Spinner.jsx'

const classNameFor = ({ variant, size, className }) =>
  cx(styles.button, styles[variant], styles[size], className)

/**
 * Accessible button with visual variants.
 * `isLoading` disables the button and shows a spinner (e.g. while a mutation runs).
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  icon,
  className,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={classNameFor({ variant, size, className })}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      {...rest}
    >
      {isLoading ? <Spinner size="sm" decorative /> : icon}
      {children && <span>{children}</span>}
    </button>
  )
}

/** Router link that looks like a button (navigation must stay a real link). */
export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}) {
  return (
    <Link to={to} className={classNameFor({ variant, size, className })} {...rest}>
      {icon}
      <span>{children}</span>
    </Link>
  )
}
