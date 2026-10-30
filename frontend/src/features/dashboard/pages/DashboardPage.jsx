import { useSearchParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import {
  ButtonLink,
  Card,
  ErrorState,
  LoadingState,
  SegmentedControl,
  StaleDataAlert,
  UpdatingRegion,
} from '../../../components/ui'
import { formatDateTime } from '../../../lib/formatters.js'
import {
  DEFAULT_RANGE,
  TIME_RANGE_OPTIONS,
  TIME_RANGES,
  getTimeRange,
} from '../../../lib/timeRange.js'
import { readEnumParam, withParams } from '../../../lib/urlParams.js'
import { IncidentList } from '../../incidents/components/IncidentList.jsx'
import { MonitorStatusTable } from '../../monitors/components/MonitorStatusTable.jsx'
import { useMonitors } from '../../monitors/hooks/useMonitors.js'
import { DashboardSkeleton } from '../components/DashboardSkeleton.jsx'
import { KpiGrid } from '../components/KpiGrid.jsx'
import { ResponseTimeChart } from '../components/ResponseTimeChart.jsx'
import { StatusBreakdown } from '../components/StatusBreakdown.jsx'
import { DASHBOARD_REFETCH_INTERVAL_MS, useDashboardSummary } from '../hooks/useDashboardSummary.js'
import styles from './DashboardPage.module.css'

const RANGE_VALUES = Object.keys(TIME_RANGES)
// The status table lists every enabled monitor: request the maximum page size (contract §1).
const ENABLED_MONITORS_PARAMS = { enabled: true, size: 100 }

/**
 * Container page. The selected range lives in the URL (?range=7d), so it survives reloads
 * and can be shared; server data comes from TanStack Query hooks; children are presentational.
 */
export function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const range = readEnumParam(searchParams, 'range', RANGE_VALUES, DEFAULT_RANGE)
  const summaryQuery = useDashboardSummary(range)

  const changeRange = (nextRange) =>
    setSearchParams((current) =>
      withParams(current, { range: nextRange }, { range: DEFAULT_RANGE }),
    )

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Health overview of active monitors, ${getTimeRange(range).description}.`}
        actions={
          <SegmentedControl
            legend="Time range"
            name="dashboard-range"
            options={TIME_RANGE_OPTIONS}
            value={range}
            onChange={changeRange}
          />
        }
      />
      <DashboardBody query={summaryQuery} />
    </>
  )
}

/** Chooses what to show for each state of the summary query. */
function DashboardBody({ query }) {
  if (query.isPending) return <DashboardSkeleton />

  if (query.isError && !query.data) {
    return (
      <Card>
        <ErrorState
          title="Dashboard unavailable"
          message="The monitoring summary could not be loaded. Check your connection and try again."
          onRetry={() => query.refetch()}
        />
      </Card>
    )
  }

  const summary = query.data
  // During a range switch the previous summary stays visible: describe the data shown, not the selection.
  const { description: rangeDescription } = getTimeRange(summary.range)

  return (
    <UpdatingRegion isUpdating={query.isPlaceholderData}>
      <StaleDataAlert query={query}>
        The dashboard could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>

      <p className={styles.generatedAt}>
        {summary.dataMode === 'SIMULATED' ? 'Simulated data generated at' : 'Data generated at'}{' '}
        <time dateTime={summary.generatedAt}>{formatDateTime(summary.generatedAt)}</time>
      </p>

      <div className={styles.layout}>
        <KpiGrid kpis={summary.kpis} rangeDescription={rangeDescription} />

        <div className={styles.twoColumns}>
          <ResponseTimeChart
            trend={summary.trend}
            range={summary.range}
            rangeDescription={rangeDescription}
          />
          <Card title="Status breakdown" description="Current status of active monitors">
            <StatusBreakdown kpis={summary.kpis} />
          </Card>
        </div>

        <div className={styles.twoColumns}>
          <Card
            title="Service status"
            actions={
              <ButtonLink to="/monitors" variant="secondary" size="sm">
                View all
              </ButtonLink>
            }
          >
            <ServiceStatus now={summary.generatedAt} />
          </Card>
          <Card
            title="Recent incidents"
            description={`Open or resolved, ${rangeDescription}`}
            actions={
              <ButtonLink to="/incidents" variant="secondary" size="sm">
                View all
              </ButtonLink>
            }
          >
            <IncidentList incidents={summary.recentIncidents} now={summary.generatedAt} />
          </Card>
        </div>
      </div>
    </UpdatingRegion>
  )
}

/**
 * The service table has its own query, so it also has its own loading and error states.
 * It polls on the same interval as the summary, so KPIs and table do not drift apart.
 */
function ServiceStatus({ now }) {
  const query = useMonitors(ENABLED_MONITORS_PARAMS, {
    refetchInterval: DASHBOARD_REFETCH_INTERVAL_MS,
  })

  if (query.isPending) return <LoadingState label="Loading monitors…" />
  if (query.isError && !query.data) {
    return (
      <ErrorState
        title="Monitors unavailable"
        message="The monitor list could not be loaded."
        onRetry={() => query.refetch()}
      />
    )
  }
  return (
    <>
      <StaleDataAlert query={query}>
        Monitor statuses could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      <MonitorStatusTable monitors={query.data.items} now={now} caption="Service status" />
    </>
  )
}
