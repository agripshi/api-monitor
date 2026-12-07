import { request } from './apiClient.js'

// REST adapter: one function per endpoint of docs/API_CONTRACT.md §4.
// Same signatures and return shapes as services/mock/mockAdapter.js.

export const apiAdapter = {
  dashboard: {
    getSummary: ({ range }, { signal } = {}) =>
      request('/dashboard/summary', { params: { range }, signal }),
  },
  monitors: {
    list: ({ page, size, search, status, enabled } = {}, { signal } = {}) =>
      request('/monitors', { params: { page, size, search, status, enabled }, signal }),
    getById: (id, { signal } = {}) => request(`/monitors/${encodeURIComponent(id)}`, { signal }),
    listChecks: (id, { range, limit } = {}, { signal } = {}) =>
      request(`/monitors/${encodeURIComponent(id)}/checks`, { params: { range, limit }, signal }),
    create: (body, { signal } = {}) => request('/monitors', { method: 'POST', body, signal }),
    update: (id, body, { signal } = {}) =>
      request(`/monitors/${encodeURIComponent(id)}`, { method: 'PATCH', body, signal }),
    // Records one SIMULATED check (no HTTP request to targetUrl). 409 if the monitor is disabled.
    runCheck: (id, { signal } = {}) =>
      request(`/monitors/${encodeURIComponent(id)}/checks/simulate`, { method: 'POST', signal }),
    archive: (id, { signal } = {}) =>
      request(`/monitors/${encodeURIComponent(id)}`, { method: 'DELETE', signal }),
  },
  incidents: {
    list: ({ page, size, status, monitorId, sort } = {}, { signal } = {}) =>
      request('/incidents', { params: { page, size, status, monitorId, sort }, signal }),
  },
}
