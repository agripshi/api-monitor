import { Link } from 'react-router'
import { Badge, EmptyState } from '../../../components/ui'
import { formatDateTime, formatRelativeTime } from '../../../lib/formatters.js'
import { getIncidentStatusMeta, getSeverityMeta } from '../../../lib/status.js'
import styles from './IncidentList.module.css'

/** Compact incident feed (used on the dashboard). */
export function IncidentList({ incidents, now }) {
  if (incidents.length === 0) {
    return (
      <EmptyState
        title="No incidents in this period"
        description="All active monitors stayed healthy."
        icon="incidents"
        headingLevel={3}
      />
    )
  }

  return (
    <ul className={styles.list}>
      {incidents.map((incident) => {
        const status = getIncidentStatusMeta(incident.status)
        const severity = getSeverityMeta(incident.severity)
        return (
          <li key={incident.id} className={styles.item}>
            <div className={styles.heading}>
              <Link to={`/monitors/${incident.monitorId}`} className={styles.monitor}>
                {incident.monitorName}
              </Link>
              <Badge tone={status.tone}>{status.label}</Badge>
            </div>
            <p className={styles.title}>
              {incident.title} · <Badge tone={severity.tone}>{severity.label}</Badge>
            </p>
            <p className={styles.meta}>
              Opened{' '}
              <time dateTime={incident.openedAt} title={formatDateTime(incident.openedAt)}>
                {formatRelativeTime(incident.openedAt, { now })}
              </time>
              {incident.resolvedAt && (
                <>
                  {' · resolved '}
                  <time dateTime={incident.resolvedAt} title={formatDateTime(incident.resolvedAt)}>
                    {formatRelativeTime(incident.resolvedAt, { now })}
                  </time>
                </>
              )}
            </p>
          </li>
        )
      })}
    </ul>
  )
}
