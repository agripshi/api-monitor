import { lazy, Suspense } from 'react'
import {
  Badge,
  Card,
  ChartContainer,
  DataTable,
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
  StaleDataAlert,
} from '../../../components/ui'
import {
  formatBucketLabel,
  formatBucketTooltip,
  formatDateTime,
  formatMs,
} from '../../../lib/formatters.js'
import { getMonitorStatusMeta } from '../../../lib/status.js'
import { useMonitorChecks } from '../hooks/useMonitors.js'
import { useIncidents } from '../../incidents/hooks/useIncidents.js'
import { IncidentTable } from '../../incidents/components/IncidentTable.jsx'

// Code splitting: Recharts is downloaded only when a monitor with checks is shown.
const CheckResponseLineChart = lazy(() => import('./CheckResponseLineChart.jsx'))

const CHECKS_PARAMS = { range: '24h', limit: 100 }
const TABLE_ROWS = 10

const columns = [
  {
    key: 'checkedAt',
    header: 'Checked at',
    isRowHeader: true,
    render: (check) => formatDateTime(check.checkedAt),
  },
  {
    key: 'status',
    header: 'Result',
    render: (check) => {
      const meta = getMonitorStatusMeta(check.status)
      return (
        <Badge tone={meta.tone}>
          <span aria-hidden="true">{meta.symbol}</span> {meta.label}
        </Badge>
      )
    },
  },
  {
    key: 'responseTimeMs',
    header: 'Response time',
    render: (check) => formatMs(check.responseTimeMs),
  },
  { key: 'httpStatusCode', header: 'HTTP', render: (check) => check.httpStatusCode ?? '—' },
  { key: 'errorCode', header: 'Error', render: (check) => check.errorCode ?? '—' },
]

/** Each section owns its own query, so one failing request never blanks the whole page. */
export function MonitorChecksSection({ monitor }) {
  const query = useMonitorChecks(monitor.id, CHECKS_PARAMS)

  if (query.isPending) return <LoadingState label="Loading checks…" />

  if (query.isError && !query.data) {
    return (
      <Card title="Recent checks">
        <ErrorState
          title="Checks unavailable"
          message="The check history could not be loaded."
          onRetry={() => query.refetch()}
        />
      </Card>
    )
  }

  const checks = query.data
  if (checks.length === 0) {
    return (
      <Card title="Recent checks">
        <EmptyState
          title="No checks in the last 24 hours"
          description="This simulated monitor has no recorded checks in the selected period."
          icon="inbox"
        />
      </Card>
    )
  }

  // The API returns newest first; the chart reads left to right, so it gets a reversed copy.
  const chartData = [...checks].reverse().map((check) => ({
    ...check,
    label: formatBucketLabel(check.checkedAt, '24h'),
    tooltipLabel: formatBucketTooltip(check.checkedAt, '24h'),
  }))
  const failed = checks.filter((check) => check.responseTimeMs == null).length

  return (
    <>
      <StaleDataAlert query={query}>
        Checks could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      <ChartContainer
        title="Response time"
        description={`Last ${checks.length} simulated checks (24h). Dashed line: degraded threshold ${formatMs(monitor.degradedThresholdMs)}.`}
        summary={`${checks.length} checks, ${failed} without a response time.`}
      >
        <Suspense fallback={<Skeleton height="100%" />}>
          <CheckResponseLineChart data={chartData} thresholdMs={monitor.degradedThresholdMs} />
        </Suspense>
      </ChartContainer>
      <Card
        title="Recent checks"
        description={`Newest ${Math.min(TABLE_ROWS, checks.length)} of ${checks.length} simulated checks.`}
      >
        <DataTable
          caption="Recent checks"
          columns={columns}
          rows={checks.slice(0, TABLE_ROWS)}
          getRowKey={(check) => check.id}
        />
      </Card>
    </>
  )
}

export function MonitorIncidentsSection({ monitorId }) {
  const query = useIncidents({ monitorId, page: 0, size: 5 })

  if (query.isPending) return <LoadingState label="Loading incidents…" />

  if (query.isError && !query.data) {
    return (
      <Card title="Related incidents">
        <ErrorState
          title="Incidents unavailable"
          message="The incidents of this monitor could not be loaded."
          onRetry={() => query.refetch()}
        />
      </Card>
    )
  }

  const incidents = query.data.items
  return (
    <Card
      title="Related incidents"
      description="Most recent incidents derived from simulated checks."
    >
      <StaleDataAlert query={query}>
        Incidents could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      {incidents.length === 0 ? (
        <EmptyState
          title="No incidents"
          description="This monitor has no recorded incidents."
          icon="inbox"
        />
      ) : (
        <IncidentTable incidents={incidents} caption="Incidents of this monitor" />
      )}
    </Card>
  )
}
