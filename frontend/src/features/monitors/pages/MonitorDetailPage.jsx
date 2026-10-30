import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import {
  Alert,
  Badge,
  Button,
  ButtonLink,
  Card,
  ConfirmDialog,
  Icon,
  StatusBadge,
  useToast,
} from '../../../components/ui'
import { formatDateTime, formatMs } from '../../../lib/formatters.js'
import { MonitorChecksSection, MonitorIncidentsSection } from '../components/MonitorActivity.jsx'
import { MonitorLoader } from '../components/MonitorLoader.jsx'
import { useArchiveMonitor } from '../hooks/useMonitorMutations.js'
import styles from './MonitorDetailPage.module.css'

// Configuration, check history, response-time chart, related incidents and archive action.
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
  const navigate = useNavigate()
  const { showToast } = useToast()
  const archiveMonitor = useArchiveMonitor(monitor.id)
  const [confirmingArchive, setConfirmingArchive] = useState(false)
  const [archiveFailed, setArchiveFailed] = useState(false)

  const handleArchive = async () => {
    try {
      await archiveMonitor.mutateAsync()
      showToast({ message: `Monitor "${monitor.name}" archived.` })
      navigate('/monitors')
    } catch {
      setConfirmingArchive(false)
      setArchiveFailed(true)
    }
  }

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
          <>
            <ButtonLink to={`/monitors/${monitor.id}/edit`} variant="secondary">
              Edit
            </ButtonLink>
            <Button variant="danger" onClick={() => setConfirmingArchive(true)}>
              Archive
            </Button>
          </>
        }
      >
        <Link to="/monitors" className={styles.back}>
          <Icon name="arrowLeft" size={16} /> Monitors
        </Link>
      </PageHeader>

      {archiveFailed && (
        <Alert tone="danger">The monitor could not be archived. Please try again.</Alert>
      )}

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

      <MonitorChecksSection monitor={monitor} />
      <MonitorIncidentsSection monitorId={monitor.id} />

      {confirmingArchive && (
        <ConfirmDialog
          title="Archive monitor?"
          message={`"${monitor.name}" will disappear from the monitor list and stop producing checks. Its incident history is kept.`}
          confirmLabel="Archive"
          tone="danger"
          isLoading={archiveMonitor.isPending}
          onConfirm={handleArchive}
          onCancel={() => setConfirmingArchive(false)}
        />
      )}
    </>
  )
}
