import { NavLink } from 'react-router'
import { cx } from '../../lib/cx.js'
import { Icon } from '../ui/Icon.jsx'
import styles from './Sidebar.module.css'

// Navigation is data: adding a page means adding an entry here, not new JSX.
const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/monitors', label: 'Monitors', icon: 'monitors' },
  { to: '/incidents', label: 'Incidents', icon: 'incidents' },
]

export function Sidebar({ ref, id, isOpen, onNavigate }) {
  return (
    <aside ref={ref} id={id} className={cx(styles.sidebar, isOpen && styles.open)}>
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden="true">
          <Icon name="monitors" size={18} />
        </span>
        <span>API Monitor</span>
      </div>

      <nav aria-label="Main">
        <ul className={styles.list}>
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              {/* NavLink adds aria-current="page" and lets us style the active route. */}
              <NavLink
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) => cx(styles.link, isActive && styles.active)}
              >
                <Icon name={item.icon} size={18} />
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <p className={styles.footer}>Simulated checks only. No outbound requests to monitor URLs.</p>
    </aside>
  )
}
