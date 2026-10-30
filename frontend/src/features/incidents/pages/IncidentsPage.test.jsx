import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { incidentsApi } from '../../../services'
import { ApiError } from '../../../services/apiError.js'
import { currentLocation, renderApp } from '../../../test/renderWithRouter.jsx'

const table = () => screen.findByRole('table', { name: 'Incident history' })
const bodyRows = (tableElement) => within(tableElement).getAllByRole('row').slice(1)
const emptyPage = { items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 }

describe('IncidentsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lists incidents newest first with severity and status badges', async () => {
    const list = vi.spyOn(incidentsApi, 'list')
    renderApp('/incidents')

    const rows = bodyRows(await table())
    expect(rows.length).toBeGreaterThan(0)
    expect(list).toHaveBeenCalledWith(
      { status: '', sort: 'openedAt,desc', page: 0, size: 10 },
      expect.anything(),
    )
    expect(screen.getAllByText(/^(Critical|Warning)$/).length).toBe(rows.length)
  })

  it('filters by status through the URL', async () => {
    const { user } = renderApp('/incidents')
    await table()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'OPEN')

    expect(currentLocation()).toBe('/incidents?status=OPEN')
    await vi.waitFor(() => {
      for (const row of bodyRows(screen.getByRole('table'))) expect(row).toHaveTextContent('Open')
    })
  })

  it('sorts oldest first and requests the allowlisted sort value', async () => {
    const list = vi.spyOn(incidentsApi, 'list')
    const { user } = renderApp('/incidents')
    await table()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'Oldest first')

    expect(currentLocation()).toBe('/incidents?sort=openedAt%2Casc')
    expect(list).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: 'openedAt,asc' }),
      expect.anything(),
    )
  })

  it('shows a filtered empty state with a way back to all incidents', async () => {
    vi.spyOn(incidentsApi, 'list').mockResolvedValueOnce(emptyPage)
    const { user } = renderApp('/incidents?status=RESOLVED')

    expect(await screen.findByText('No incidents match this filter')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Show all incidents' }))
    expect(currentLocation()).toBe('/incidents')
  })

  it('shows "No incidents recorded" when the history is empty', async () => {
    vi.spyOn(incidentsApi, 'list').mockResolvedValue(emptyPage)
    renderApp('/incidents')
    expect(await screen.findByText('No incidents recorded')).toBeInTheDocument()
  })

  it('shows an error with retry', async () => {
    vi.spyOn(incidentsApi, 'list').mockRejectedValueOnce(
      new ApiError({ status: 500, title: 'Internal error' }),
    )
    const { user } = renderApp('/incidents')

    expect(await screen.findByText('Incidents unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await table()).toBeInTheDocument()
  })
})
