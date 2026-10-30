import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { BrowserRouter } from 'react-router'
import { ToastProvider } from '../components/ui/ToastProvider.jsx'
import { createQueryClient } from '../lib/queryClient.js'
import { AppRoutes } from './AppRoutes.jsx'

/** Root component: app-wide providers (server-state cache + router). */
export function App() {
  // Lazy initializer: the QueryClient is created once, not on every render.
  const [queryClient] = useState(() => createQueryClient())

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}
