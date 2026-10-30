import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../../../test/renderWithRouter.jsx'

describe('DashboardPage', () => {
  it('renders KPIs, status breakdown, service table and recent incidents', async () => {
    renderApp('/dashboard')
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })

    const kpis = screen.getByRole('region', { name: 'Key indicators' })
    expect(within(kpis).getByText('Active monitors')).toBeInTheDocument()
    expect(within(kpis).getByText('Availability')).toBeInTheDocument()

    expect(screen.getByRole('region', { name: 'Status breakdown' })).toBeInTheDocument()
    const table = screen.getByRole('table', { name: 'Service status' })
    expect(within(table).getByRole('link', { name: 'Orders API' })).toBeInTheDocument()

    const incidents = screen.getByRole('region', { name: 'Recent incidents' })
    expect(within(incidents).getAllByText('Open').length).toBeGreaterThan(0)
  })

  it('switches between 24h and 7d ranges', async () => {
    const { user } = renderApp('/dashboard')
    await screen.findByRole('heading', { level: 1, name: 'Dashboard' })

    expect(screen.getByRole('radio', { name: '24h' })).toBeChecked()
    expect(screen.getByText(/hourly buckets/)).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: '7d' }))

    expect(screen.getByRole('radio', { name: '7d' })).toBeChecked()
    expect(screen.getByText(/daily buckets/)).toBeInTheDocument()
    expect(screen.getByText(/Health overview of active monitors, last 7 days/)).toBeInTheDocument()
    // 7 full UTC days plus a partial one, unless "now" is exactly midnight UTC.
    expect(screen.getByText(/across [78] periods/)).toBeInTheDocument()
  })
})
