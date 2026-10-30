import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { mockAdapter } from '../services/mock/mockAdapter.js'
import { renderApp } from '../test/renderWithRouter.jsx'

const heading = (name) => screen.findByRole('heading', { level: 1, name })

describe('routing', () => {
  it('redirects / to the dashboard', async () => {
    renderApp('/')
    expect(await heading('Dashboard')).toBeInTheDocument()
    expect(document.title).toBe('Dashboard · API Monitor')
  })

  it('shows the Not Found page for unknown routes', async () => {
    renderApp('/does-not-exist')
    expect(await heading('Page not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
  })

  it('navigates with the sidebar and marks the current page', async () => {
    const { user } = renderApp('/dashboard')
    const nav = screen.getByRole('navigation', { name: 'Main' })

    await user.click(within(nav).getByRole('link', { name: 'Monitors' }))
    expect(await heading('Monitors')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Monitors' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await user.click(within(nav).getByRole('link', { name: 'Incidents' }))
    expect(await heading('Incidents')).toBeInTheDocument()
  })

  it('always shows the simulated-data label', async () => {
    renderApp('/incidents')
    await heading('Incidents')
    expect(screen.getByText('Demo data — simulated checks')).toBeInTheDocument()
  })

  it('opens monitor details from the list and handles unknown ids', async () => {
    const [first] = (await mockAdapter.monitors.list()).items
    const { user } = renderApp('/monitors')
    await user.click(await screen.findByRole('link', { name: first.name }))
    expect(await heading(first.name)).toBeInTheDocument()
    expect(screen.getByText(first.targetUrl)).toBeInTheDocument()
    expect(screen.getByText(/no outbound network requests/i)).toBeInTheDocument()
  })

  it.each(['/monitors/unknown-id', '/monitors/unknown-id/edit'])(
    'shows "Monitor not found" for %s',
    async (route) => {
      renderApp(route)
      expect(await heading('Monitor not found')).toBeInTheDocument()
    },
  )

  it('renders the create monitor route', async () => {
    renderApp('/monitors/new')
    expect(await heading('Create monitor')).toBeInTheDocument()
  })

  it('toggles the mobile navigation drawer', async () => {
    const { user } = renderApp('/dashboard')
    const toggle = screen.getByRole('button', { name: 'Open navigation' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(screen.getByRole('button', { name: 'Close navigation', expanded: true })).toBeVisible()
    expect(
      within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link')[0],
    ).toHaveFocus()

    await user.keyboard('{Escape}')
    const reopened = screen.getByRole('button', { name: 'Open navigation' })
    expect(reopened).toHaveAttribute('aria-expanded', 'false')
    expect(reopened).toHaveFocus()
  })

  it('moves focus to the page content after navigating from the drawer', async () => {
    const { user } = renderApp('/dashboard')
    await user.click(screen.getByRole('button', { name: 'Open navigation' }))
    await user.click(screen.getByRole('link', { name: 'Incidents' }))
    expect(await heading('Incidents')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveFocus()
  })
})
