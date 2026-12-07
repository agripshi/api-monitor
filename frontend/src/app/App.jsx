import { BrowserRouter } from 'react-router'
import { ToastProvider } from '../components/ui/ToastProvider.jsx'
import { RefreshProvider } from '../hooks/RefreshProvider.jsx'
import { AppRoutes } from './AppRoutes.jsx'

/** Root component: app-wide providers (refresh counter, toasts, router). */
export function App() {
  return (
    <RefreshProvider>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </RefreshProvider>
  )
}
