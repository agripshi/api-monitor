import { useState } from 'react'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, SegmentedControl } from '../../../components/ui'
import { formatDateTime } from '../../../lib/formatters.js'
import { DEFAULT_RANGE, TIME_RANGE_OPTIONS, getTimeRange } from '../../../lib/timeRange.js'
import { IncidentList } from '../../incidents/components/IncidentList.jsx'
import { MonitorStatusTable } from '../../monitors/components/MonitorStatusTable.jsx'
import { KpiGrid } from '../components/KpiGrid.jsx'
import { ResponseTimeChart } from '../components/ResponseTimeChart.jsx'
import { StatusBreakdown } from '../components/StatusBreakdown.jsx'
import { useDemoDashboard } from '../hooks/useDemoDashboard.js'
import styles from './DashboardPage.module.css'

/**
 * Container page: owns the selected range (UI state) and composes presentational
 * components, passing data down via props.
 */
export function DashboardPage() {
  const [range, setRange] = useState(DEFAULT_RANGE)
  const { summary, monitors } = useDemoDashboard(range)
  const { description: rangeDescription } = getTimeRange(range)

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Health overview of active monitors, ${rangeDescription}.`}
        actions={
          <SegmentedControl
            legend="Time range"
            name="dashboard-range"
            options={TIME_RANGE_OPTIONS}
            value={range}
            onChange={setRange}
          />
        }
      />

      <p className={styles.generatedAt}>
        Simulated data generated at{' '}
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
            <MonitorStatusTable
              monitors={monitors}
              now={summary.generatedAt}
              caption="Service status"
            />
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
    </>
  )
}
