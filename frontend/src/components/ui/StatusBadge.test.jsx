import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge.jsx'

describe('StatusBadge', () => {
  it.each([
    ['UP', 'Up', '✓'],
    ['DEGRADED', 'Degraded', '!'],
    ['DOWN', 'Down', '✕'],
    ['UNKNOWN', 'Unknown', '?'],
  ])('renders %s with a text label and a non-color symbol', (status, label, symbol) => {
    render(<StatusBadge status={status} />)
    const badge = screen.getByText(label)
    expect(badge).toHaveAttribute('data-status', status)
    expect(badge).toHaveAttribute('title')
    expect(badge.querySelector('[aria-hidden="true"]')).toHaveTextContent(symbol)
  })

  it('falls back to Unknown for missing or unexpected values', () => {
    const { rerender } = render(<StatusBadge status={null} />)
    expect(screen.getByText('Unknown')).toBeInTheDocument()
    rerender(<StatusBadge status="BROKEN" />)
    expect(screen.getByText('Unknown')).toBeInTheDocument()
  })
})
