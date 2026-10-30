import { config } from '../../lib/config.js'
import { Badge } from '../ui/Badge.jsx'
import { Button } from '../ui/Button.jsx'
import { Icon } from '../ui/Icon.jsx'
import styles from './Header.module.css'
import { RefreshButton } from './RefreshButton.jsx'

const DATA_SOURCE_LABELS = { mock: 'Mock data source', api: 'REST API' }

export function Header({ menuButtonRef, isNavOpen, navId, onToggleNav }) {
  return (
    <header className={styles.header}>
      <Button
        ref={menuButtonRef}
        variant="ghost"
        className={styles.menuButton}
        icon={<Icon name={isNavOpen ? 'close' : 'menu'} />}
        aria-label={isNavOpen ? 'Close navigation' : 'Open navigation'}
        aria-expanded={isNavOpen}
        aria-controls={navId}
        onClick={onToggleNav}
      />
      <span className={styles.brand}>API Monitor</span>

      <div className={styles.meta}>
        {/* Spec: simulated telemetry must always be visibly labelled. */}
        <Badge tone="info" className={styles.demoBadge}>
          <Icon name="info" size={14} />
          Demo data — simulated checks
        </Badge>
        <span className={styles.source}>{DATA_SOURCE_LABELS[config.dataSource]}</span>
        <RefreshButton />
      </div>
    </header>
  )
}
