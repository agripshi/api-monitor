import { useId } from 'react'
import { cx } from '../../lib/cx.js'
import styles from './Card.module.css'

/**
 * Surface container with optional header (title, description, actions).
 * `children` is the card body: this is composition, the parent decides the content.
 */
export function Card({
  title,
  description,
  actions,
  as: Element = 'section',
  className,
  children,
}) {
  const titleId = useId()
  const hasHeader = title || actions

  return (
    <Element className={cx(styles.card, className)} aria-labelledby={title ? titleId : undefined}>
      {hasHeader && (
        <header className={styles.header}>
          <div>
            {title && (
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
            )}
            {description && <p className={styles.description}>{description}</p>}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </header>
      )}
      <div className={styles.body}>{children}</div>
    </Element>
  )
}
