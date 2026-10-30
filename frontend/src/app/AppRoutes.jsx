import { Navigate, Route, Routes } from 'react-router'
import { AppShell } from '../components/layout/AppShell.jsx'
import { DashboardPage } from '../features/dashboard/pages/DashboardPage.jsx'
import { IncidentsPage } from '../features/incidents/pages/IncidentsPage.jsx'
import { MonitorDetailPage } from '../features/monitors/pages/MonitorDetailPage.jsx'
import { MonitorFormPage } from '../features/monitors/pages/MonitorFormPage.jsx'
import { MonitorsPage } from '../features/monitors/pages/MonitorsPage.jsx'
import { NotFoundPage } from './pages/NotFoundPage.jsx'

/**
 * Route table (spec §3), declarative React Router API.
 * The layout route renders <AppShell />, whose <Outlet /> displays the matched child page.
 * Kept separate from the <BrowserRouter> so tests can wrap it in a <MemoryRouter>.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="monitors">
          <Route index element={<MonitorsPage />} />
          <Route path="new" element={<MonitorFormPage />} />
          <Route path=":monitorId" element={<MonitorDetailPage />} />
          <Route path=":monitorId/edit" element={<MonitorFormPage />} />
        </Route>
        <Route path="incidents" element={<IncidentsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
