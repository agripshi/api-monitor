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
  },
  incidents: {
    list: ({ page, size, status, monitorId, sort } = {}, { signal } = {}) =>
      request('/incidents', { params: { page, size, status, monitorId, sort }, signal }),
  },
}
