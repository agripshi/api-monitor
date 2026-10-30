import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDemoDataset } from '../../../services/mock/demoStore.js'
import { monitorsApi } from '../../../services'
import { ApiError } from '../../../services/apiError.js'
import { currentLocation, renderApp } from '../../../test/renderWithRouter.jsx'

// Full-page flows type into real inputs: allow more than the 5s default on slow machines.
vi.setConfig({ testTimeout: 20_000 })

describe('Monitor create / edit / archive flows', () => {
  afterEach(() => vi.restoreAllMocks())

  async function fillCreateForm(
    user,
    { name = 'Billing API', url = 'https://example.com/health' } = {},
  ) {
    await screen.findByRole('form', { name: 'Create monitor' })
    await user.type(screen.getByLabelText('Name'), name)
    await user.type(screen.getByLabelText('Target URL'), url)
  }

  it('creates a monitor, shows a toast and opens its detail page', async () => {
    const { user } = renderApp('/monitors/new')
    await fillCreateForm(user)
    await user.click(screen.getByRole('button', { name: 'Create monitor' }))

    expect(await screen.findByRole('heading', { name: 'Billing API' })).toBeInTheDocument()
    expect(currentLocation()).toMatch(/^\/monitors\/[\w-]+$/)
    expect(screen.getByText('Monitor "Billing API" created.')).toBeInTheDocument()
  })

  it('shows client validation errors only after blur/submit and does not call the API', async () => {
    const spy = vi.spyOn(monitorsApi, 'create')
    const { user } = renderApp('/monitors/new')
    await screen.findByRole('form', { name: 'Create monitor' })
    expect(screen.queryByText(/must contain between/)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Name'))
    await user.tab()
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(/between 3 and 100/)

    await user.type(screen.getByLabelText('Target URL'), 'http://insecure.example.com')
    await user.click(screen.getByRole('button', { name: 'Create monitor' }))
    const alert = screen.getByRole('alert')
    expect(
      within(alert).getByText(/Target URL: Target URL must be an absolute HTTPS URL/),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Target URL')).toHaveAttribute('aria-invalid', 'true')
    expect(spy).not.toHaveBeenCalled()
  })

  it('keeps the typed values and shows server field errors when the save is rejected', async () => {
    vi.spyOn(monitorsApi, 'create').mockRejectedValue(
      new ApiError({
        status: 400,
        title: 'Validation failed',
        detail: 'The submitted monitor data is invalid.',
        fieldErrors: { name: 'Name is already used.' },
      }),
    )
    const { user } = renderApp('/monitors/new')
    await fillCreateForm(user)
    await user.click(screen.getByRole('button', { name: 'Create monitor' }))

    expect(await screen.findByText('Name is already used.', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Billing API')
    expect(screen.getByRole('button', { name: 'Create monitor' })).toBeEnabled()

    await user.type(screen.getByLabelText('Name'), '2')
    expect(screen.queryByText('Name is already used.', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('shows a generic error when the server is unreachable', async () => {
    vi.spyOn(monitorsApi, 'create').mockRejectedValue(
      new ApiError({ status: 0, title: 'Network error' }),
    )
    const { user } = renderApp('/monitors/new')
    await fillCreateForm(user)
    await user.click(screen.getByRole('button', { name: 'Create monitor' }))
    expect(await screen.findByText(/could not be saved/)).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Billing API')
  })

  it('asks for confirmation when cancelling a dirty form', async () => {
    const { user } = renderApp('/monitors/new')
    await fillCreateForm(user)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    const dialog = screen.getByRole('dialog', { name: 'Discard changes?' })
    await user.click(within(dialog).getByRole('button', { name: 'Keep editing' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(currentLocation()).toBe('/monitors/new')

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'Discard changes' }))
    await waitFor(() => expect(currentLocation()).toBe('/monitors'))
  })

  it('cancels a pristine form without asking', async () => {
    const { user } = renderApp('/monitors/new')
    await screen.findByRole('form', { name: 'Create monitor' })
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(currentLocation()).toBe('/monitors'))
  })

  it('edits a monitor with PATCH (no mode in the body)', async () => {
    const monitor = getDemoDataset().monitors[0]
    const spy = vi.spyOn(monitorsApi, 'update')
    const { user, queryClient } = renderApp(`/monitors/${monitor.id}/edit`)
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries')
    const name = await screen.findByLabelText('Name')
    expect(name).toHaveValue(monitor.name)

    await user.clear(name)
    await user.type(name, 'Renamed monitor')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('heading', { name: 'Renamed monitor' })).toBeInTheDocument()
    expect(spy.mock.calls[0][1]).not.toHaveProperty('mode')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['incidents'] }) // denormalised monitorName
    expect(screen.getByText('Monitor updated.')).toBeInTheDocument()
  })

  it('archives after confirmation and returns to the list', async () => {
    const monitor = getDemoDataset().monitors[0]
    const { user } = renderApp(`/monitors/${monitor.id}`)
    await user.click(await screen.findByRole('button', { name: 'Archive' }))

    const dialog = screen.getByRole('dialog', { name: 'Archive monitor?' })
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(currentLocation()).toBe(`/monitors/${monitor.id}`)

    await user.click(screen.getByRole('button', { name: 'Archive' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }))

    await waitFor(() => expect(currentLocation()).toBe('/monitors'))
    expect(await screen.findByText(`Monitor "${monitor.name}" archived.`)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: monitor.name })).not.toBeInTheDocument()
  })

  it('keeps the page and reports a failed archive', async () => {
    const monitor = getDemoDataset().monitors[0]
    vi.spyOn(monitorsApi, 'archive').mockRejectedValue(new ApiError({ status: 503, title: 'x' }))
    const { user } = renderApp(`/monitors/${monitor.id}`)
    await user.click(await screen.findByRole('button', { name: 'Archive' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Archive' }))
    expect(await screen.findByText(/could not be archived/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('Monitor detail activity', () => {
  it('shows recent checks and related incidents of the monitor', async () => {
    const monitor = getDemoDataset().monitors[0]
    renderApp(`/monitors/${monitor.id}`)

    expect(await screen.findByRole('table', { name: 'Recent checks' })).toBeInTheDocument()
    expect(screen.getAllByText(/simulated checks/i).length).toBeGreaterThan(0)
    expect(await screen.findByRole('heading', { name: 'Related incidents' })).toBeInTheDocument()
  })

  it('isolates a failing checks request from the rest of the page', async () => {
    const monitor = getDemoDataset().monitors[0]
    vi.spyOn(monitorsApi, 'listChecks').mockRejectedValue(new ApiError({ status: 503, title: 'x' }))
    renderApp(`/monitors/${monitor.id}`)

    expect(await screen.findByText('Checks unavailable')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: monitor.name })).toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('shows the not-found page for unknown monitors', async () => {
    renderApp('/monitors/missing')
    expect(await screen.findByText(/not found/i)).toBeInTheDocument()
  })
})
