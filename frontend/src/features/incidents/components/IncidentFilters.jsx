import { Select, Toolbar } from '../../../components/ui'
import { INCIDENT_SORT_OPTIONS, PAGE_SIZE_OPTIONS } from '../../../lib/listOptions.js'
import { INCIDENT_STATUS, getIncidentStatusMeta } from '../../../lib/status.js'

const STATUS_OPTIONS = [
  { value: '', label: 'All incidents' },
  ...Object.values(INCIDENT_STATUS).map((status) => ({
    value: status,
    label: getIncidentStatusMeta(status).label,
  })),
]
const SIZE_OPTIONS = PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: String(size) }))

/** Controlled filter bar: values come from the URL via props, changes go up via callbacks. */
export function IncidentFilters({ filters, onChange }) {
  return (
    <Toolbar label="Incident filters">
      <Select
        label="Status"
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={(event) => onChange({ status: event.target.value })}
      />
      <Select
        label="Sort by"
        options={INCIDENT_SORT_OPTIONS}
        value={filters.sort}
        onChange={(event) => onChange({ sort: event.target.value })}
      />
      <Select
        label="Rows per page"
        options={SIZE_OPTIONS}
        value={String(filters.size)}
        onChange={(event) => onChange({ size: Number(event.target.value) })}
      />
    </Toolbar>
  )
}
