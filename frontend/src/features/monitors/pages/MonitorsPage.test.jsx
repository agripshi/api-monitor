import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { monitorsApi } from '../../../services'
import { ApiError } from '../../../services/apiError.js'
import { currentLocation, renderApp } from '../../../test/renderWithRouter.jsx'

const table = () => screen.findByRole('table', { name: 'All monitors' })
const rowNames = (tableElement) =>
  within(tableElement)
    .getAllByRole('rowheader')
    .map((cell) => within(cell).getByRole('link').textContent)

describe('MonitorsPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lists every monitor sorted by name, with the total', async () => {
    renderApp('/monitors')
    expect(screen.getByRole('status')).toHaveTextContent('Loading monitors…')

    const names = rowNames(await table())
    expect(names).toHaveLength(7)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    expect(screen.getByText('7 monitors')).toBeInTheDocument()
    expect(screen.getByText('Showing 1–7 of 7')).toBeInTheDocument()
  })

  it('applies the search on submit and stores it in the URL', async () => {
    const { user } = renderApp('/monitors')
    await table()

    await user.type(screen.getByRole('searchbox', { name: 'Search' }), 'orders')
    expect(currentLocation()).toBe('/monitors') // typing alone does not filter
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(currentLocation()).toBe('/monitors?search=orders')
    expect(await screen.findByText('1 matching monitor')).toBeInTheDocument()
    expect(rowNames(await table())).toEqual(['Orders API'])
  })

  it('filters by status from the URL', async () => {
    renderApp('/monitors?status=UP')
    const rows = within(await table())
      .getAllByRole('row')
      .slice(1)
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(row).toHaveTextContent('Up')
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('UP')
  })

  it('shows an empty state with "Clear filters" when nothing matches', async () => {
    const { user } = renderApp('/monitors?search=zzz-no-match')

    expect(await screen.findByText('No monitors match your filters')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Clear filters' }))

    expect(currentLocation()).toBe('/monitors')
    expect(await table()).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue('')
  })

  it('paginates with the page number in the URL and resets it when filters change', async () => {
    const { user } = renderApp('/monitors?size=5')
    expect(rowNames(await table())).toHaveLength(5)
    expect(screen.getByText('Page 1 of 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(currentLocation()).toBe('/monitors?size=5&page=2')
    expect(await screen.findByText('Showing 6–7 of 7')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '10')
    expect(currentLocation()).toBe('/monitors')
  })

  it('offers to go back to the first page when the URL page is past the end', async () => {
    const { user } = renderApp('/monitors?page=9')
    expect(await screen.findByText('This page is empty')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Go to first page' }))
    expect(currentLocation()).toBe('/monitors')
    expect(await table()).toBeInTheDocument()
  })

  it('treats an out-of-range page number in the URL as page 1', async () => {
    renderApp('/monitors?page=99999999999999999999')
    expect(rowNames(await table())).toHaveLength(7)
  })

  it('keeps an empty result visible and warns when a background refresh fails', async () => {
    const list = vi.spyOn(monitorsApi, 'list')
    const { user } = renderApp('/monitors?search=zzz')
    expect(await screen.findByText('No monitors match your filters')).toBeInTheDocument()

    list.mockRejectedValueOnce(new ApiError({ status: 503, title: 'Service unavailable' }))
    await user.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(await screen.findByText(/could not be refreshed/)).toBeInTheDocument()
    expect(screen.getByText('No monitors match your filters')).toBeInTheDocument()
  })

  it('shows an error with retry when the list cannot be loaded', async () => {
    vi.spyOn(monitorsApi, 'list').mockRejectedValueOnce(
      new ApiError({ status: 0, title: 'Network error' }),
    )
    const { user } = renderApp('/monitors')

    expect(await screen.findByText('Monitors unavailable')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await table()).toBeInTheDocument()
  })

  it('shows the "No monitors yet" state when there are no monitors at all', async () => {
    vi.spyOn(monitorsApi, 'list').mockResolvedValue({
      items: [],
      page: 0,
      size: 10,
      totalElements: 0,
      totalPages: 0,
    })
    renderApp('/monitors')
    expect(await screen.findByText('No monitors yet')).toBeInTheDocument()
  })
})
