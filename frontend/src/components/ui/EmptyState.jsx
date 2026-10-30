import { Icon } from './Icon.jsx'
import styles from './States.module.css'

/** Informative empty state, with an optional call to action (any React node). */
export function EmptyState({ title, description, action, icon = 'inbox', headingLevel = 2 }) {
  const Heading = `h${headingLevel}`
  return (
    <div className={styles.state}>
      <span className={styles.icon}>
        <Icon name={icon} size={28} />
      </span>
      <Heading className={styles.title}>{title}</Heading>
      {description && <p className={styles.description}>{description}</p>}
      {action}
    </div>
  )
}
