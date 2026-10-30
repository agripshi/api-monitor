import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { Card, ErrorState, LoadingState, StaleDataAlert } from '../../../components/ui'
import { isNotFoundError } from '../../../services/apiError.js'
import { useMonitor } from '../hooks/useMonitors.js'
import { MonitorNotFound } from './MonitorNotFound.jsx'

/**
 * Loads one monitor and handles loading / 404 / error, then calls `children(monitor)`.
 * This is the "render prop" pattern: the parent decides what to render with the data,
 * while this component owns the repetitive state handling shared by detail and edit pages.
 */
export function MonitorLoader({ monitorId, children }) {
  const query = useMonitor(monitorId)

  if (query.isPending) {
    return (
      <>
        <PageHeader title="Monitor" />
        <LoadingState label="Loading monitor…" />
      </>
    )
  }

  if (query.isError && isNotFoundError(query.error)) return <MonitorNotFound />

  // A failed background refetch keeps showing the monitor already loaded, with a warning.
  if (query.isError && !query.data) {
    return (
      <>
        <PageHeader title="Monitor" />
        <Card>
          <ErrorState
            title="Monitor unavailable"
            message="The monitor could not be loaded. Check your connection and try again."
            onRetry={() => query.refetch()}
          />
        </Card>
      </>
    )
  }

  return (
    <>
      <StaleDataAlert query={query}>
        This monitor could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      {children(query.data)}
    </>
  )
}
