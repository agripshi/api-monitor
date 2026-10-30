import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, Icon } from '../../../components/ui'
import { getDemoGeneratedAt, getDemoMonitors } from '../../../services/mock/demoStore.js'
import { MonitorStatusTable } from '../components/MonitorStatusTable.jsx'

// M1: read-only list from demo data. M2 adds search, status filter, pagination (URL state)
// and TanStack Query; the presentational MonitorStatusTable stays the same.
export function MonitorsPage() {
  const monitors = getDemoMonitors()

  return (
    <>
      <PageHeader
        title="Monitors"
        description="Simulated API monitors and their latest status."
        actions={
          <ButtonLink to="/monitors/new" icon={<Icon name="plus" size={16} />}>
            Create monitor
          </ButtonLink>
        }
      />
      <Card title="All monitors" description={`${monitors.length} monitors`}>
        <MonitorStatusTable monitors={monitors} now={getDemoGeneratedAt()} caption="All monitors" />
      </Card>
    </>
  )
}
