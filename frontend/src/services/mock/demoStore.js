// Read-only demo data access used by M1 pages.
// In M2 this module is replaced by async service modules (mock + api adapters)
// consumed through TanStack Query, without changing presentational components.

import { buildDashboardSummary, listIncidentDtos, listMonitorDtos } from './domain.js'
import { createDemoDataset } from './demoDataset.js'

// Generated once when the app loads, anchored to the current time.
const dataset = createDemoDataset()

export const getDemoDashboardSummary = (range) => buildDashboardSummary(dataset, range)
export const getDemoMonitors = () => listMonitorDtos(dataset)
export const getDemoMonitorById = (id) =>
  getDemoMonitors().find((monitor) => monitor.id === id) ?? null
export const getDemoIncidents = () => listIncidentDtos(dataset)
export const getDemoGeneratedAt = () => dataset.generatedAt
