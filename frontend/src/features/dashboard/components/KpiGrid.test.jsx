import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { KpiGrid } from './KpiGrid.jsx'

const baseKpis = {
  totalMonitors: 6,
  upCount: 3,
  degradedCount: 1,
  downCount: 1,
  unknownCount: 1,
  availabilityPercent: 98.1,
  errorRatePercent: 1.9,
  avgResponseTimeMs: 312.6,
  p95ResponseTimeMs: 778,
}

const valueOf = (label) => {
  const term = screen.getByText(label, { selector: 'dt' })
  return within(term.parentElement).getAllByRole('definition')[0].textContent
}

describe('KpiGrid', () => {
  it('renders formatted KPI values', () => {
    render(<KpiGrid kpis={baseKpis} rangeDescription="last 24 hours" />)
    expect(valueOf('Active monitors')).toBe('6')
    expect(valueOf('Down')).toBe('1')
    expect(valueOf('Availability')).toMatch(/^98[.,]1%$/)
    expect(valueOf('P95 response')).toMatch(/^778 ms$/)
  })

  it('shows N/A (not 0 or 100%) when there are no checks in range', () => {
    const empty = {
      ...baseKpis,
      availabilityPercent: null,
      errorRatePercent: null,
      avgResponseTimeMs: null,
      p95ResponseTimeMs: null,
    }
    render(<KpiGrid kpis={empty} rangeDescription="last 24 hours" />)
    for (const label of ['Availability', 'Error rate', 'Avg response', 'P95 response']) {
      expect(valueOf(label)).toBe('N/A')
    }
  })
})
