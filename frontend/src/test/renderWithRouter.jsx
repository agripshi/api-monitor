import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { AppRoutes } from '../app/AppRoutes.jsx'
import { ToastProvider } from '../components/ui/ToastProvider.jsx'
import { RefreshProvider } from '../hooks/RefreshProvider.jsx'

/** Renders the current URL so tests can assert on search params (?range=7d). */
function LocationProbe() {
  const location = useLocation()
  return <span hidden data-testid="location">{`${location.pathname}${location.search}`}</span>
}

function TestProviders({ route, children }) {
  return (
    <RefreshProvider>
      <ToastProvider>
        <MemoryRouter initialEntries={[route]}>
          {children}
          <LocationProbe />
        </MemoryRouter>
      </ToastProvider>
    </RefreshProvider>
  )
}

/** Renders the full route tree at `route`, returning RTL queries plus a userEvent instance. */
export function renderApp(route = '/') {
  return renderWithRouter(<AppRoutes />, { route })
}

/** Renders any UI that needs router and/or app context. */
export function renderWithRouter(ui, { route = '/' } = {}) {
  return {
    user: userEvent.setup(),
    ...render(<TestProviders route={route}>{ui}</TestProviders>),
  }
}

/** Current URL (path + query string) as rendered by LocationProbe. */
export const currentLocation = () => screen.getByTestId('location').textContent
