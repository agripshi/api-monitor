import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '../../test/mswServer.js'
import { ApiError } from '../apiError.js'
import { buildUrl, request } from './apiClient.js'

const API = 'http://localhost:3000/api/v1'

describe('buildUrl', () => {
  it('resolves the base path and skips empty parameters', () => {
    const url = buildUrl('/monitors', { page: 0, size: 10, search: '', status: null, x: undefined })
    expect(url.pathname).toBe('/api/v1/monitors')
    expect(url.search).toBe('?page=0&size=10')
  })
})

describe('request', () => {
  it('returns the parsed JSON body', async () => {
    server.use(http.get(`${API}/health`, () => HttpResponse.json({ status: 'UP' })))
    await expect(request('/health')).resolves.toEqual({ status: 'UP' })
  })

  it('returns null for 204 No Content', async () => {
    server.use(http.delete(`${API}/monitors/1`, () => new HttpResponse(null, { status: 204 })))
    await expect(request('/monitors/1', { method: 'DELETE' })).resolves.toBeNull()
  })

  it('sends a JSON body with the right content type', async () => {
    let received
    server.use(
      http.post(`${API}/monitors`, async ({ request: req }) => {
        received = { type: req.headers.get('content-type'), body: await req.json() }
        return HttpResponse.json({ id: '1' }, { status: 201 })
      }),
    )
    await request('/monitors', { method: 'POST', body: { name: 'Orders API' } })
    expect(received).toEqual({ type: 'application/json', body: { name: 'Orders API' } })
  })

  it('maps a ProblemDetail response to ApiError', async () => {
    server.use(
      http.post(`${API}/monitors`, () =>
        HttpResponse.json(
          {
            type: 'about:blank',
            title: 'Validation failed',
            status: 400,
            detail: 'The submitted monitor data is invalid.',
            fieldErrors: { name: 'Name must contain between 3 and 100 characters.' },
          },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )

    const error = await request('/monitors', { method: 'POST', body: {} }).catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 400,
      title: 'Validation failed',
      detail: 'The submitted monitor data is invalid.',
      fieldErrors: { name: 'Name must contain between 3 and 100 characters.' },
    })
  })

  it('still produces an ApiError when the error body is not JSON', async () => {
    server.use(
      http.get(`${API}/dashboard/summary`, () => new HttpResponse('Bad gateway', { status: 502 })),
    )
    const error = await request('/dashboard/summary').catch((e) => e)
    expect(error).toMatchObject({ name: 'ApiError', status: 502, detail: null })
    expect(error.title).toBeTruthy()
  })

  it('maps a network failure to status 0 without leaking technical details', async () => {
    server.use(http.get(`${API}/monitors`, () => HttpResponse.error()))
    const error = await request('/monitors').catch((e) => e)
    expect(error).toMatchObject({ status: 0, title: 'Network error' })
  })
})
