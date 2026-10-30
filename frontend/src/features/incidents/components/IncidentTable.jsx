import { Link } from 'react-router'
import { Badge, DataTable } from '../../../components/ui'
import { formatDateTime } from '../../../lib/formatters.js'
import { getIncidentStatusMeta, getSeverityMeta } from '../../../lib/status.js'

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

/** Presentational incident history table (the page handles loading, errors and empty states). */
export function IncidentTable({ incidents, caption = 'Incident history' }) {
  return (
    <DataTable
      caption={caption}
      columns={columns}
      rows={incidents}
      getRowKey={(incident) => incident.id}
    />
  )
}
