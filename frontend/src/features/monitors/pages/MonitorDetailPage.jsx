import { Link, useParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { Badge, ButtonLink, Card, Icon, StatusBadge } from '../../../components/ui'
import { formatDateTime, formatMs } from '../../../lib/formatters.js'
import { MonitorLoader } from '../components/MonitorLoader.jsx'
import styles from './MonitorDetailPage.module.css'

// Configuration overview. M3 adds check history, response-time chart and related incidents.
export function MonitorDetailPage() {
  // useParams reads the dynamic `:monitorId` segment of the current URL.
  const { monitorId } = useParams()
  return (
    <MonitorLoader monitorId={monitorId}>
      {(monitor) => <MonitorDetails monitor={monitor} />}
    </MonitorLoader>
  )
}

function MonitorDetails({ monitor }) {
  const details = [
    ['Target URL', <code key="url">{monitor.targetUrl}</code>],
    [
      'Mode',
      <Badge key="mode" tone="info">
        {monitor.mode}
      </Badge>,
    ],
    ['Enabled', monitor.enabled ? 'Yes' : 'No (paused)'],
    ['Degraded threshold', formatMs(monitor.degradedThresholdMs)],
    ['Timeout', formatMs(monitor.timeoutMs)],
    ['Check interval', `${monitor.intervalSeconds / 60} min`],
    ['Last check', formatDateTime(monitor.lastCheckedAt)],
    ['Last response time', formatMs(monitor.lastResponseTimeMs)],
  ]

  return (
    <>
      <PageHeader
        title={monitor.name}
        description={monitor.description}
        actions={
          <ButtonLink to={`/monitors/${monitor.id}/edit`} variant="secondary">
            Edit
          </ButtonLink>
        }
      >
        <Link to="/monitors" className={styles.back}>
          <Icon name="arrowLeft" size={16} /> Monitors
        </Link>
      </PageHeader>

      <Card
        title="Configuration"
        description="Simulated monitor; no outbound network requests are made to the target URL."
        actions={<StatusBadge status={monitor.currentStatus} />}
      >
        <dl className={styles.details}>
          {details.map(([term, value]) => (
            <div key={term} className={styles.row}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  )
}
