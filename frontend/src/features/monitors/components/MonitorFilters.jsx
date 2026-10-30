import { useState } from 'react'
import { Button, Icon, Input, Select, Toolbar } from '../../../components/ui'
import { PAGE_SIZE_OPTIONS } from '../../../lib/listOptions.js'
import { MONITOR_STATUS_ORDER, getMonitorStatusMeta } from '../../../lib/status.js'
import styles from './MonitorFilters.module.css'

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  ...MONITOR_STATUS_ORDER.map((status) => ({
    value: status,
    label: getMonitorStatusMeta(status).label,
  })),
]
const SIZE_OPTIONS = PAGE_SIZE_OPTIONS.map((size) => ({ value: String(size), label: String(size) }))

/**
 * Presentational filter bar. The applied filters come from the parent (URL state);
 * changes are reported through callbacks, the component never touches the URL itself.
 */
export function MonitorFilters({ filters, onSearch, onStatusChange, onSizeChange }) {
  return (
    <Toolbar label="Monitor filters">
      {/* `key`: when the applied search changes elsewhere (clear filters, back button),
          React re-creates SearchForm, resetting its draft text to the new value. */}
      <SearchForm key={filters.search} initialValue={filters.search} onSearch={onSearch} />
      <Select
        label="Status"
        options={STATUS_OPTIONS}
        value={filters.status}
        onChange={(event) => onStatusChange(event.target.value)}
      />
      <Select
        label="Rows per page"
        options={SIZE_OPTIONS}
        value={String(filters.size)}
        onChange={(event) => onSizeChange(Number(event.target.value))}
      />
    </Toolbar>
  )
}

/**
 * The text being typed is local UI state (useState); it becomes a URL filter only when
 * the form is submitted, so we don't query the API on every keystroke.
 */
function SearchForm({ initialValue, onSearch }) {
  const [draft, setDraft] = useState(initialValue)

  const handleSubmit = (event) => {
    event.preventDefault()
    onSearch(draft.trim())
  }

  return (
    <form role="search" className={styles.search} onSubmit={handleSubmit}>
      <Input
        label="Search"
        type="search"
        placeholder="Name or target URL"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className={styles.searchField}
      />
      <Button type="submit" variant="secondary" icon={<Icon name="search" size={16} />}>
        Search
      </Button>
    </form>
  )
}
