// Contract compatibility (spec §7 rule 8): for the same call, the REST adapter must return
// exactly what the mock adapter returns. MSW plays the backend by serving the mock result,
// and records the request so we also verify that parameters reach the API correctly.

import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../test/mswServer.js'
import { apiAdapter } from './api/apiAdapter.js'
import { mockAdapter } from './mock/mockAdapter.js'

const API = 'http://localhost:3000/api/v1'

/** Fake backend: answers `path` with `respond(url)` (a JSON body) and records the URLs. */
function fakeBackend(path, respond) {
  const requests = []
  server.use(
    http.get(`${API}${path}`, async ({ request }) => {
      const url = new URL(request.url)
      requests.push(url)
      return HttpResponse.json(await respond(url))
    }),
  )
  return requests
}

describe('mock and api adapters expose the same contract', () => {
  it.each(['24h', '7d'])('dashboard summary for range=%s', async (range) => {
    const expected = await mockAdapter.dashboard.getSummary({ range })
    const requests = fakeBackend('/dashboard/summary', () => expected)

    const actual = await apiAdapter.dashboard.getSummary({ range })

    expect(actual).toEqual(expected)
    expect(requests[0].searchParams.get('range')).toBe(range)
    expect(Object.keys(actual).sort()).toEqual(
      ['dataMode', 'generatedAt', 'kpis', 'range', 'recentIncidents', 'trend'].sort(),
    )
  })

  it('monitor list with filters and paging', async () => {
    const params = { page: 0, size: 5, search: 'api', status: '', enabled: true }
    const expected = await mockAdapter.monitors.list(params)
    const requests = fakeBackend('/monitors', () => expected)

    expect(await apiAdapter.monitors.list(params)).toEqual(expected)
    expect(Object.fromEntries(requests[0].searchParams)).toEqual({
      page: '0',
      size: '5',
      search: 'api',
      enabled: 'true',
    })
    expect(Object.keys(expected).sort()).toEqual(
      ['items', 'page', 'size', 'totalElements', 'totalPages'].sort(),
    )
  })

  it('monitor detail', async () => {
    const [first] = (await mockAdapter.monitors.list({ size: 1 })).items
    const expected = await mockAdapter.monitors.getById(first.id)
    fakeBackend(`/monitors/${first.id}`, () => expected)

    expect(await apiAdapter.monitors.getById(first.id)).toEqual(expected)
  })

  it('incident list with status and sort', async () => {
    const params = { page: 0, size: 10, status: 'RESOLVED', sort: 'openedAt,asc' }
    const expected = await mockAdapter.incidents.list(params)
    const requests = fakeBackend('/incidents', () => expected)

    expect(await apiAdapter.incidents.list(params)).toEqual(expected)
    expect(requests[0].searchParams.get('sort')).toBe('openedAt,asc')
    expect(requests[0].searchParams.get('status')).toBe('RESOLVED')
  })

  it('errors: both adapters reject with an ApiError carrying the same status', async () => {
    const mockError = await mockAdapter.dashboard.getSummary({ range: '1y' }).catch((e) => e)
    server.use(
      http.get(`${API}/dashboard/summary`, () =>
        HttpResponse.json(
          { title: mockError.title, status: 400, detail: mockError.detail },
          { status: 400 },
        ),
      ),
    )
    const apiError = await apiAdapter.dashboard.getSummary({ range: '1y' }).catch((e) => e)

    expect(mockError).toMatchObject({ name: 'ApiError', status: 400 })
    expect(apiError).toMatchObject({ name: 'ApiError', status: 400, detail: mockError.detail })
  })

  it('checks list passes range and limit', async () => {
    const [first] = (await mockAdapter.monitors.list({ size: 1 })).items
    const params = { range: '24h', limit: 3 }
    const expected = await mockAdapter.monitors.listChecks(first.id, params)
    const requests = fakeBackend(`/monitors/${first.id}/checks`, () => expected)

    expect(await apiAdapter.monitors.listChecks(first.id, params)).toEqual(expected)
    expect(Object.fromEntries(requests[0].searchParams)).toEqual({ range: '24h', limit: '3' })
  })

  it('create, update and archive use POST, PATCH and DELETE with the expected body', async () => {
    const seen = []
    const record =
      (method) =>
      async ({ request }) => {
        const text = await request.text()
        seen.push([method, new URL(request.url).pathname, text ? JSON.parse(text) : null])
        return method === 'DELETE'
          ? new HttpResponse(null, { status: 204 })
          : HttpResponse.json({ id: 'm1' })
      }
    server.use(
      http.post(`${API}/monitors`, record('POST')),
      http.patch(`${API}/monitors/m1`, record('PATCH')),
      http.delete(`${API}/monitors/m1`, record('DELETE')),
    )

    await apiAdapter.monitors.create({ name: 'A' })
    await apiAdapter.monitors.update('m1', { name: 'B' })
    expect(await apiAdapter.monitors.archive('m1')).toBeNull()

    expect(seen).toEqual([
      ['POST', '/api/v1/monitors', { name: 'A' }],
      ['PATCH', '/api/v1/monitors/m1', { name: 'B' }],
      ['DELETE', '/api/v1/monitors/m1', null],
    ])
  })
})
