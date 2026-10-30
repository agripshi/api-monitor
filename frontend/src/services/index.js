// Single entry point of the service layer. Feature Hooks import from here and never
// know whether data comes from the in-browser mock or the REST API (spec §7, rule 8).

import { config } from '../lib/config.js'
import { apiAdapter } from './api/apiAdapter.js'
import { mockAdapter } from './mock/mockAdapter.js'

const adapter = config.dataSource === 'api' ? apiAdapter : mockAdapter

export const dashboardApi = adapter.dashboard
export const monitorsApi = adapter.monitors
export const incidentsApi = adapter.incidents
