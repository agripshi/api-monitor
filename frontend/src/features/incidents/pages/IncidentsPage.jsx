import { useSearchParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Pagination,
  StaleDataAlert,
  UpdatingRegion,
} from '../../../components/ui'
import { DEFAULT_INCIDENT_SORT, DEFAULT_PAGE_SIZE } from '../../../lib/listOptions.js'
import { withParams } from '../../../lib/urlParams.js'
import { IncidentFilters } from '../components/IncidentFilters.jsx'
import { IncidentTable } from '../components/IncidentTable.jsx'
import { useIncidents } from '../hooks/useIncidents.js'
import { readIncidentListParams, toIncidentsQuery } from '../incidentListParams.js'

// Default values are left out of the URL to keep links short.
const URL_DEFAULTS = { sort: DEFAULT_INCIDENT_SORT, size: DEFAULT_PAGE_SIZE, page: 1 }

/** Container page: incident history with status filter, sorting and pagination in the URL. */
export function IncidentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readIncidentListParams(searchParams)
  const query = useIncidents(toIncidentsQuery(filters))

  const updateUrl = (updates) =>
    setSearchParams((current) => withParams(current, updates, URL_DEFAULTS))
  // Filtering or re-sorting changes the result set, so go back to page 1.
  const changeFilters = (updates) => updateUrl({ ...updates, page: null })
  const goToPage = (page) => updateUrl({ page })

  const total = query.data?.totalElements

  return (
    <>
      <PageHeader title="Incidents" description="Simulated incident history." />
      <Card
        title="Incident history"
        description={total === undefined ? undefined : `${total} incident${total === 1 ? '' : 's'}`}
      >
        <IncidentFilters filters={filters} onChange={changeFilters} />
        <IncidentListContent
          query={query}
          filters={filters}
          onClearFilters={() => changeFilters({ status: null })}
          onPageChange={goToPage}
        />
      </Card>
    </>
  )
}

function IncidentListContent({ query, filters, onClearFilters, onPageChange }) {
  if (query.isPending) return <LoadingState label="Loading incidents…" />

  if (query.isError && !query.data) {
    return (
      <ErrorState
        title="Incidents unavailable"
        message="The incident history could not be loaded. Check your connection and try again."
        onRetry={() => query.refetch()}
      />
    )
  }

  return (
    <UpdatingRegion isUpdating={query.isPlaceholderData}>
      <StaleDataAlert query={query}>
        The incident history could not be refreshed. Showing the last loaded data.
      </StaleDataAlert>
      <IncidentListBody
        page={query.data}
        filters={filters}
        onClearFilters={onClearFilters}
        onPageChange={onPageChange}
      />
    </UpdatingRegion>
  )
}

/** Loaded data: an empty state, or the table with pagination. */
function IncidentListBody({ page, filters, onClearFilters, onPageChange }) {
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
    return (
      <EmptyState
        title={filters.status ? 'No incidents match this filter' : 'No incidents recorded'}
        description={
          filters.status
            ? 'Try showing all incidents.'
            : 'Incidents appear here when a monitor goes down.'
        }
        icon="incidents"
        headingLevel={3}
        action={
          filters.status && (
            <Button variant="secondary" onClick={onClearFilters}>
              Show all incidents
            </Button>
          )
        }
      />
    )
  }

  return (
    <>
      <IncidentTable incidents={items} />
      <Pagination
        label="Incident pages"
        page={filters.page}
        totalPages={totalPages}
        totalElements={totalElements}
        pageSize={filters.size}
        onPageChange={onPageChange}
      />
    </>
  )
}
