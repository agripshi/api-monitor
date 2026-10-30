import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import styles from './PageHeader.module.css'

/** Page title (the single <h1> of each page), description and page-level actions. */
export function PageHeader({ title, description, actions, children }) {
  useDocumentTitle(title)

  return (
    <div className={styles.pageHeader}>
      <div className={styles.text}>
        {children}
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  )
}
