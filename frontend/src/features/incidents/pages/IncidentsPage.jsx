import { Link } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { Badge, Card, DataTable, EmptyState } from '../../../components/ui'
import { formatDateTime } from '../../../lib/formatters.js'
import { getIncidentStatusMeta, getSeverityMeta } from '../../../lib/status.js'
import { getDemoIncidents } from '../../../services/mock/demoStore.js'

const columns = [
  {
    key: 'monitorName',
    header: 'Monitor',
    isRowHeader: true,
    render: (incident) => (
      <Link to={`/monitors/${incident.monitorId}`}>{incident.monitorName}</Link>
    ),
  },
  { key: 'title', header: 'Incident' },
  {
    key: 'severity',
    header: 'Severity',
    render: (incident) => {
      const meta = getSeverityMeta(incident.severity)
      return <Badge tone={meta.tone}>{meta.label}</Badge>
    },
  },
  {
    key: 'status',
    header: 'Status',
    render: (incident) => {
      const meta = getIncidentStatusMeta(incident.status)
      return <Badge tone={meta.tone}>{meta.label}</Badge>
    },
  },
  { key: 'openedAt', header: 'Opened', render: (incident) => formatDateTime(incident.openedAt) },
  {
    key: 'resolvedAt',
    header: 'Resolved',
    render: (incident) => (incident.resolvedAt ? formatDateTime(incident.resolvedAt) : '—'),
  },
  { key: 'cause', header: 'Cause', render: (incident) => incident.cause ?? '—' },
]

// M1: read-only table, most recent first. M2 adds status filter, sorting and pagination.
export function IncidentsPage() {
  const incidents = getDemoIncidents()

  return (
    <>
      <PageHeader title="Incidents" description="Simulated incident history, most recent first." />
      <Card title="Incident history" description={`${incidents.length} incidents`}>
        <DataTable
          caption="Incident history"
          columns={columns}
          rows={incidents}
          getRowKey={(incident) => incident.id}
          emptyState={
            <EmptyState
              title="No incidents recorded"
              description="Incidents appear here when a monitor goes down."
              icon="incidents"
              headingLevel={3}
            />
          }
        />
      </Card>
    </>
  )
}
