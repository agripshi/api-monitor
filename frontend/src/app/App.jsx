import { BrowserRouter } from 'react-router'
import { AppRoutes } from './AppRoutes.jsx'

/** Root component: app-wide providers go here (TanStack Query provider arrives in M2). */
export function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
