import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { dashboardApi, monitorsApi } from '../../../services'
import { ApiError } from '../../../services/apiError.js'
import { currentLocation, renderApp } from '../../../test/renderWithRouter.jsx'

const serverError = () =>
  new ApiError({ status: 503, title: 'Service unavailable', detail: 'Simulated outage' })

// Generous timeout: the lazy-loaded chart makes the first render slow when the whole suite runs in parallel.
const kpiRegion = () => screen.findByRole('region', { name: 'Key indicators' }, { timeout: 4000 })

describe('DashboardPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows a skeleton, then KPIs, status breakdown, service table and recent incidents', async () => {
    renderApp('/dashboard')
    expect(screen.getByRole('status')).toHaveTextContent('Loading dashboard…')

    const kpis = await kpiRegion()
    expect(within(kpis).getByText('Active monitors')).toBeInTheDocument()
    expect(within(kpis).getByText('Availability')).toBeInTheDocument()
    expect(screen.getByText(/Simulated data generated at/)).toBeInTheDocument()

    expect(screen.getByRole('region', { name: 'Status breakdown' })).toBeInTheDocument()
    const table = await screen.findByRole('table', { name: 'Service status' })
    expect(within(table).getByRole('link', { name: 'Orders API' })).toBeInTheDocument()

    const incidents = screen.getByRole('region', { name: 'Recent incidents' })
    expect(within(incidents).getAllByText('Open').length).toBeGreaterThan(0)
  })

  it('keeps the selected range in the URL and requests the matching summary', async () => {
    const getSummary = vi.spyOn(dashboardApi, 'getSummary')
    const { user } = renderApp('/dashboard')
    await kpiRegion()

    expect(screen.getByRole('radio', { name: '24h' })).toBeChecked()
    expect(screen.getByText(/hourly buckets/)).toBeInTheDocument()
    expect(getSummary).toHaveBeenLastCalledWith({ range: '24h' }, expect.anything())

    await user.click(screen.getByRole('radio', { name: '7d' }))

    expect(currentLocation()).toBe('/dashboard?range=7d')
    expect(getSummary).toHaveBeenLastCalledWith({ range: '7d' }, expect.anything())
    expect(await screen.findByText(/daily buckets/)).toBeInTheDocument()
    expect(screen.getByText(/Health overview of active monitors, last 7 days/)).toBeInTheDocument()
    // 7 full UTC days plus a partial one, unless "now" is exactly midnight UTC.
    expect(screen.getByText(/across [78] periods/)).toBeInTheDocument()

    // The default range is not written in the URL.
    await user.click(screen.getByRole('radio', { name: '24h' }))
    expect(currentLocation()).toBe('/dashboard')
  })

  it('reads the range from the URL and ignores invalid values', async () => {
    renderApp('/dashboard?range=7d')
    await kpiRegion()
    expect(screen.getByRole('radio', { name: '7d' })).toBeChecked()

    renderApp('/dashboard?range=1y')
    expect(screen.getAllByRole('radio', { name: '24h' }).at(-1)).toBeChecked()
  })

  it('shows a non-technical error with retry when the summary cannot be loaded', async () => {
    vi.spyOn(dashboardApi, 'getSummary').mockRejectedValueOnce(serverError())
    const { user } = renderApp('/dashboard')

    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('heading', { name: 'Dashboard unavailable' }),
    ).toBeInTheDocument()
    expect(alert).not.toHaveTextContent('Simulated outage')

    await user.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(await kpiRegion()).toBeInTheDocument()
  })

  it('handles a failing monitor list inside its own card', async () => {
    vi.spyOn(monitorsApi, 'list').mockRejectedValueOnce(serverError())
    renderApp('/dashboard')

    expect(await kpiRegion()).toBeInTheDocument()
    const card = screen.getByRole('region', { name: 'Service status' })
    expect(await within(card).findByText('Monitors unavailable')).toBeInTheDocument()
  })

  it('keeps the data and warns when a background refresh fails', async () => {
    const getSummary = vi.spyOn(dashboardApi, 'getSummary')
    const { user } = renderApp('/dashboard')
    await kpiRegion()

    getSummary.mockRejectedValueOnce(serverError())
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(await screen.findByText(/could not be refreshed/)).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Key indicators' })).toBeInTheDocument()
  })

  it('warns inside the service card when only the monitor list fails to refresh', async () => {
    const list = vi.spyOn(monitorsApi, 'list')
    const { user } = renderApp('/dashboard')
    const card = await screen.findByRole('region', { name: 'Service status' })
    await within(card).findByRole('table')

    list.mockRejectedValueOnce(serverError())
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(
      await within(card).findByText(/Monitor statuses could not be refreshed/),
    ).toBeInTheDocument()
    expect(within(card).getByRole('table')).toBeInTheDocument()
  })
})
