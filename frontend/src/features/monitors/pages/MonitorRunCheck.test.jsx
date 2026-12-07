import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { monitorsApi } from '../../../services'
import { ApiError } from '../../../services/apiError.js'
import { getDemoDataset } from '../../../services/mock/demoStore.js'
import { runSimulatedCheck } from '../../../services/mock/monitorMutations.js'
import { renderApp } from '../../../test/renderWithRouter.jsx'

const findMonitor = (enabled) => getDemoDataset().monitors.find((m) => m.enabled === enabled)

describe('Run simulated check', () => {
  afterEach(() => vi.restoreAllMocks())

  it('runs a check, shows the result and adds it to the monitor history', async () => {
    const monitor = findMonitor(true)
    const before = getDemoDataset().checks.filter((c) => c.monitorId === monitor.id).length
    const { user } = renderApp(`/monitors/${monitor.id}`)

    await user.click(await screen.findByRole('button', { name: 'Run simulated check' }))

    expect(await screen.findByText(/Simulated check completed:/)).toBeInTheDocument()
    expect(getDemoDataset().checks.filter((c) => c.monitorId === monitor.id)).toHaveLength(
      before + 1,
    )
    expect(screen.getByRole('button', { name: 'Run simulated check' })).toBeEnabled()
  })

  it('shows "Running…" and disables the button while the request is pending', async () => {
    const monitor = findMonitor(true)
    let finish
    vi.spyOn(monitorsApi, 'runCheck').mockReturnValue(
      new Promise((resolve) => {
        finish = () => resolve({ status: 'UP' })
      }),
    )
    const { user } = renderApp(`/monitors/${monitor.id}`)
    await user.click(await screen.findByRole('button', { name: 'Run simulated check' }))

    expect(screen.getByRole('button', { name: 'Running…' })).toBeDisabled()
    finish()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Run simulated check' })).toBeEnabled(),
    )
  })

  it('disables the button for a paused monitor', async () => {
    const monitor = findMonitor(false)
    renderApp(`/monitors/${monitor.id}`)
    expect(await screen.findByRole('button', { name: 'Run simulated check' })).toBeDisabled()
  })

  it('shows an error when the request fails', async () => {
    const monitor = findMonitor(true)
    vi.spyOn(monitorsApi, 'runCheck').mockRejectedValue(new ApiError({ status: 0, title: 'x' }))
    const { user } = renderApp(`/monitors/${monitor.id}`)
    await user.click(await screen.findByRole('button', { name: 'Run simulated check' }))
    expect(await screen.findByText(/could not be run/)).toBeInTheDocument()
  })
})

describe('runSimulatedCheck (mock rules)', () => {
  const createId = (() => {
    let n = 0
    return () => `id-${++n}`
  })()

  it('rejects a disabled monitor with 409', () => {
    const monitor = findMonitor(false)
    expect(() =>
      runSimulatedCheck(getDemoDataset(), monitor.id, { random: () => 0.5, createId }),
    ).toThrow(expect.objectContaining({ status: 409 }))
  })

  it('opens an incident on DOWN and resolves it on the next successful check', () => {
    const dataset = getDemoDataset()
    const monitor = findMonitor(true)
    const openIncidents = () =>
      dataset.incidents.filter((i) => i.monitorId === monitor.id && !i.resolvedAt)

    const down = runSimulatedCheck(dataset, monitor.id, {
      now: new Date(Date.now() + 1000),
      random: () => 0,
      createId,
    })
    expect(down.status).toBe('DOWN')
    expect(down.source).toBe('SIMULATED')
    expect(openIncidents()).toHaveLength(1)

    runSimulatedCheck(dataset, monitor.id, {
      now: new Date(Date.now() + 2000),
      random: () => 0.9,
      createId,
    })
    expect(openIncidents()).toHaveLength(0)
  })
})
