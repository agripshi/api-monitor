import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Button } from './Button.jsx'
import { DataTable } from './DataTable.jsx'
import { EmptyState } from './EmptyState.jsx'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { ErrorState } from './ErrorState.jsx'
import { Input } from './Input.jsx'
import { SegmentedControl } from './SegmentedControl.jsx'
import { Select } from './Select.jsx'

describe('Button', () => {
  it('calls onClick when pressed', async () => {
    const onClick = vi.fn()
    render(<Button onClick={onClick}>Save</Button>)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('is disabled and busy while loading', () => {
    render(<Button isLoading>Save</Button>)
    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeDisabled()
    expect(button).toHaveAttribute('aria-busy', 'true')
  })
})

describe('Input and Select', () => {
  it('associates label, hint and error with the input', () => {
    render(<Input label="Name" hint="3 to 100 characters" error="Name is required" />)
    const input = screen.getByLabelText('Name')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('3 to 100 characters Name is required')
  })

  it('renders select options from data', () => {
    const options = [
      { value: 'UP', label: 'Up' },
      { value: 'DOWN', label: 'Down' },
    ]
    render(<Select label="Status" options={options} defaultValue="DOWN" />)
    expect(screen.getByLabelText('Status')).toHaveValue('DOWN')
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })
})

describe('SegmentedControl', () => {
  function Harness() {
    const [value, setValue] = useState('24h')
    return (
      <>
        <SegmentedControl
          legend="Time range"
          name="range"
          options={[
            { value: '24h', label: '24h' },
            { value: '7d', label: '7d' },
          ]}
          value={value}
          onChange={setValue}
        />
        <output>{value}</output>
      </>
    )
  }

  it('is a controlled radio group', async () => {
    render(<Harness />)
    expect(screen.getByRole('radio', { name: '24h' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: '7d' }))
    expect(screen.getByRole('radio', { name: '7d' })).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent('7d')
  })
})

describe('ErrorState and EmptyState', () => {
  it('announces errors and offers a retry', async () => {
    const onRetry = vi.fn()
    render(<ErrorState message="Backend unavailable." onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Backend unavailable.')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('hides the retry button when no callback is given', () => {
    render(<ErrorState />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('renders an empty state with its call to action', () => {
    render(<EmptyState title="No results" action={<button type="button">Clear</button>} />)
    expect(screen.getByRole('heading', { name: 'No results' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument()
  })
})

describe('DataTable', () => {
  const columns = [
    { key: 'name', header: 'Name', isRowHeader: true },
    { key: 'latency', header: 'Latency', align: 'end', render: (row) => `${row.latency} ms` },
  ]

  it('renders headers and rows using the column configuration', () => {
    const rows = [
      { id: 'a', name: 'Alpha', latency: 10 },
      { id: 'b', name: 'Beta', latency: 20 },
    ]
    render(<DataTable caption="Monitors" columns={columns} rows={rows} getRowKey={(r) => r.id} />)
    expect(screen.getByRole('table', { name: 'Monitors' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Beta' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '20 ms' })).toBeInTheDocument()
  })

  it('renders the empty state when there are no rows', () => {
    render(
      <DataTable
        caption="Monitors"
        columns={columns}
        rows={[]}
        getRowKey={(r) => r.id}
        emptyState={<p>Nothing here</p>}
      />,
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText('Nothing here')).toBeInTheDocument()
  })
})

describe('ErrorBoundary', () => {
  function Boom() {
    throw new Error('boom')
  }

  it('shows the fallback when a child throws and recovers when resetKey changes', () => {
    // React reports caught render errors via console.error: keep the test output clean.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { rerender } = render(
      <ErrorBoundary resetKey="/a" fallback={<p>Fallback</p>}>
        <Boom />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Fallback')).toBeInTheDocument()

    rerender(
      <ErrorBoundary resetKey="/b" fallback={<p>Fallback</p>}>
        <p>Recovered</p>
      </ErrorBoundary>,
    )
    expect(screen.getByText('Recovered')).toBeInTheDocument()
    consoleError.mockRestore()
  })
})
