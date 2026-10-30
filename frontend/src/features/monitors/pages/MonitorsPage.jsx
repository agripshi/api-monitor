import { useSearchParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Pagination,
  StaleDataAlert,
  UpdatingRegion,
} from '../../../components/ui'
import { DEFAULT_PAGE_SIZE } from '../../../lib/listOptions.js'
import { withParams } from '../../../lib/urlParams.js'
import { MonitorFilters } from '../components/MonitorFilters.jsx'
import { MonitorStatusTable } from '../components/MonitorStatusTable.jsx'
import { useMonitors } from '../hooks/useMonitors.js'
import { readMonitorListParams, toMonitorsQuery } from '../monitorListParams.js'

// Default values are left out of the URL to keep links short.
const URL_DEFAULTS = { size: DEFAULT_PAGE_SIZE, page: 1 }

/**
 * Container page: filters and page number live in the URL (shareable, back-button friendly),
 * the list comes from TanStack Query. Changing any filter goes back to page 1.
 */
export function MonitorsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readMonitorListParams(searchParams)
  const query = useMonitors(toMonitorsQuery(filters))
  const hasFilters = Boolean(filters.search || filters.status)

  const updateUrl = (updates) =>
    setSearchParams((current) => withParams(current, updates, URL_DEFAULTS))
  // Any filter change alters the result set, so go back to page 1.
  const changeFilters = (updates) => updateUrl({ ...updates, page: null })
  const goToPage = (page) => updateUrl({ page })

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
      <Card title="All monitors" description={describeTotal(query.data, hasFilters)}>
        <MonitorFilters
          filters={filters}
          onSearch={(search) => changeFilters({ search })}
          onStatusChange={(status) => changeFilters({ status })}
          onSizeChange={(size) => changeFilters({ size })}
        />
        <MonitorListContent
          query={query}
          filters={filters}
          hasFilters={hasFilters}
          onClearFilters={() => changeFilters({ search: null, status: null })}
          onPageChange={goToPage}
        />
      </Card>
    </>
  )
}

function describeTotal(page, hasFilters) {
  if (!page) return undefined
  const noun = page.totalElements === 1 ? 'monitor' : 'monitors'
  return `${page.totalElements} ${hasFilters ? `matching ${noun}` : noun}`
}

/** One branch per query state: loading, error, the three empty cases, data. */
function MonitorListContent({ query, filters, hasFilters, onClearFilters, onPageChange }) {
  if (query.isPending) return <LoadingState label="Loading monitors…" />

  if (query.isError && !query.data) {
    return (
      <ErrorState
        title="Monitors unavailable"
        message="The monitor list could not be loaded. Check your connection and try again."
        onRetry={() => query.refetch()}
      />
    )
  }

  return (
    <UpdatingRegion isUpdating={query.isPlaceholderData}>
      <StaleDataAlert query={query}>
        The list could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      <MonitorListBody
        page={query.data}
        filters={filters}
        hasFilters={hasFilters}
        onClearFilters={onClearFilters}
        onPageChange={onPageChange}
      />
    </UpdatingRegion>
  )
}

/** Loaded data: one of the three empty cases, or the table with pagination. */
function MonitorListBody({ page, filters, hasFilters, onClearFilters, onPageChange }) {
  const { items, totalElements, totalPages } = page

  if (items.length === 0) {
    if (totalElements > 0) {
      return (
        <EmptyState
          title="This page is empty"
          description={`There are only ${totalPages} page(s) of results.`}
          headingLevel={3}
          action={<Button onClick={() => onPageChange(1)}>Go to first page</Button>}
        />
      )
    }
    if (hasFilters) {
      return (
        <EmptyState
          title="No monitors match your filters"
          description="Try a different search term or status."
          icon="search"
          headingLevel={3}
          action={
            <Button variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          }
        />
      )
    }
    return (
      <EmptyState
        title="No monitors yet"
        description="Create a simulated monitor to start tracking its health."
        icon="monitors"
        headingLevel={3}
        action={<ButtonLink to="/monitors/new">Create monitor</ButtonLink>}
      />
    )
  }

  return (
    <>
      <MonitorStatusTable monitors={items} caption="All monitors" />
      <Pagination
        label="Monitor pages"
        page={filters.page}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={filters.size}
        onPageChange={onPageChange}
      />
    </>
  )
}
