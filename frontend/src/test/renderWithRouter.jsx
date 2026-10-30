import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { AppRoutes } from '../app/AppRoutes.jsx'
import { ToastProvider } from '../components/ui/ToastProvider.jsx'
import { createQueryClient } from '../lib/queryClient.js'

/** A fresh cache per test (no shared state between tests) that fails fast (no retries). */
export function createTestQueryClient() {
  return createQueryClient({ retry: false })
}

/** Renders the current URL so tests can assert on search params (?range=7d). */
function LocationProbe() {
  const location = useLocation()
  return <span hidden data-testid="location">{`${location.pathname}${location.search}`}</span>
}

function TestProviders({ route, queryClient, children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <MemoryRouter initialEntries={[route]}>
          {children}
          <LocationProbe />
        </MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}

/** Renders the full route tree at `route`, returning RTL queries plus a userEvent instance. */
export function renderApp(route = '/', { queryClient = createTestQueryClient() } = {}) {
  return renderWithRouter(<AppRoutes />, { route, queryClient })
}

/** Renders any UI that needs router and/or query context. */
export function renderWithRouter(ui, { route = '/', queryClient = createTestQueryClient() } = {}) {
  return {
    user: userEvent.setup(),
    queryClient,
    ...render(
      <TestProviders route={route} queryClient={queryClient}>
        {ui}
      </TestProviders>,
    ),
  }
}

/** Current URL (path + query string) as rendered by LocationProbe. */
export const currentLocation = () => screen.getByTestId('location').textContent
