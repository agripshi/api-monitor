import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { AppRoutes } from '../app/AppRoutes.jsx'

/** Renders the full route tree at `route`, returning RTL queries plus a userEvent instance. */
export function renderApp(route = '/') {
  return {
    user: userEvent.setup(),
    ...render(
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>,
    ),
  }
}

/** Renders a component that needs router context (e.g. contains <Link>). */
export function renderWithRouter(ui, { route = '/' } = {}) {
  return {
    user: userEvent.setup(),
    ...render(<MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>),
  }
}
