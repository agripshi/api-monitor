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
import { useAction } from '../../../hooks/useAction.js'
import { useRefresh } from '../../../hooks/refreshContext.js'
import { formatDateTime, formatMs } from '../../../lib/formatters.js'
import { getMonitorStatusMeta } from '../../../lib/status.js'
import { monitorsApi } from '../../../services'
import { MonitorChecksSection, MonitorIncidentsSection } from '../components/MonitorActivity.jsx'
import { MonitorLoader } from '../components/MonitorLoader.jsx'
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
  const archiveMonitor = useAction(() => monitorsApi.archive(monitor.id))
  const runCheck = useAction(() => monitorsApi.runCheck(monitor.id))
  const { refresh } = useRefresh()
  const [confirmingArchive, setConfirmingArchive] = useState(false)
  const [archiveFailed, setArchiveFailed] = useState(false)

  const handleRunCheck = async () => {
    try {
      const check = await runCheck.run()
      const { label } = getMonitorStatusMeta(check.status)
      showToast({ message: `Simulated check completed: ${label}.` })
      // A new check changes the status, history and incidents on screen: reload them.
      refresh()
    } catch {
      // The error is shown by the Alert below (runCheck.isError).
    }
  }

  const handleArchive = async () => {
    try {
      await archiveMonitor.run()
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
            <Button
              variant="secondary"
              onClick={handleRunCheck}
              isLoading={runCheck.isPending}
              disabled={!monitor.enabled}
              title={monitor.enabled ? undefined : 'Enable the monitor to run a check'}
            >
              {runCheck.isPending ? 'Running…' : 'Run simulated check'}
            </Button>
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

      {runCheck.isError && (
        <Alert tone="danger">The simulated check could not be run. Please try again.</Alert>
      )}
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
