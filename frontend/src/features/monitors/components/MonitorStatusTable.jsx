import { Link } from 'react-router'
import { Badge, DataTable, EmptyState, StatusBadge } from '../../../components/ui'
import { formatDateTime, formatMs, formatRelativeTime } from '../../../lib/formatters.js'
import styles from './MonitorStatusTable.module.css'

/**
 * Presentational table of monitors. It receives data via props and knows nothing
 * about where the data comes from (mock today, REST API later).
 * `now` is the reference time for "x minutes ago" labels.
 */
export function MonitorStatusTable({ monitors, now, caption = 'Monitors' }) {
  const columns = [
    {
      key: 'name',
      header: 'Monitor',
      isRowHeader: true,
      render: (monitor) => (
        <div className={styles.nameCell}>
          <Link to={`/monitors/${monitor.id}`} className={styles.name}>
            {monitor.name}
          </Link>
          <span className={styles.target}>{monitor.targetUrl}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (monitor) => (
        <div className={styles.statusCell}>
          <StatusBadge status={monitor.currentStatus} />
          {!monitor.enabled && <Badge>Paused</Badge>}
        </div>
      ),
    },
    {
      key: 'lastResponseTimeMs',
      header: 'Last response',
      align: 'end',
      render: (monitor) => formatMs(monitor.lastResponseTimeMs),
    },
    {
      key: 'degradedThresholdMs',
      header: 'Threshold',
      align: 'end',
      render: (monitor) => formatMs(monitor.degradedThresholdMs),
    },
    {
      key: 'lastCheckedAt',
      header: 'Last check',
      render: (monitor) =>
        monitor.lastCheckedAt ? (
          <time dateTime={monitor.lastCheckedAt} title={formatDateTime(monitor.lastCheckedAt)}>
            {formatRelativeTime(monitor.lastCheckedAt, { now })}
          </time>
        ) : (
          'Never'
        ),
    },
  ]

  return (
    <DataTable
      caption={caption}
      columns={columns}
      rows={monitors}
      getRowKey={(monitor) => monitor.id}
      emptyState={
        <EmptyState
          title="No monitors yet"
          description="Create a simulated monitor to start tracking its health."
          icon="monitors"
          headingLevel={3}
        />
      }
    />
  )
}
