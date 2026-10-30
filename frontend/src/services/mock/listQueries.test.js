import { describe, expect, it } from 'vitest'
import { paginate, parseRange, queryIncidents, queryMonitors } from './listQueries.js'

const monitor = (id, name, overrides = {}) => ({
  id,
  name,
  targetUrl: `https://${name.toLowerCase().replaceAll(' ', '-')}.example.com/health`,
  enabled: true,
  currentStatus: 'UP',
  ...overrides,
})

const monitors = [
  monitor('m3', 'orders API', { currentStatus: 'DOWN' }),
  monitor('m1', 'Auth Service'),
  monitor('m2', 'Search API', { currentStatus: 'DEGRADED', enabled: false }),
]

const incident = (id, openedAt, status = 'RESOLVED', monitorId = 'm1') => ({
  id,
  monitorId,
  openedAt,
  status,
})

const incidents = [
  incident('b', '2026-10-30T10:00:00Z'),
  incident('a', '2026-10-30T10:00:00Z', 'OPEN', 'm3'),
  incident('c', '2026-10-29T08:00:00Z'),
]

const ids = (page) => page.items.map((item) => item.id)

describe('paginate', () => {
  it('returns the Page<T> envelope', () => {
    expect(paginate([1, 2, 3, 4, 5], { page: 1, size: 2 })).toEqual({
      items: [3, 4],
      page: 1,
      size: 2,
      totalElements: 5,
      totalPages: 3,
    })
  })

  it('returns an empty page past the end and zero pages for no items', () => {
    expect(paginate([1, 2], { page: 5, size: 2 }).items).toEqual([])
    expect(paginate([], { page: 0, size: 10 })).toMatchObject({ totalElements: 0, totalPages: 0 })
  })
})

describe('queryMonitors', () => {
  it('sorts by name (case-insensitive) with defaults page=0 size=10', () => {
    const page = queryMonitors(monitors)
    expect(ids(page)).toEqual(['m1', 'm3', 'm2'])
    expect(page).toMatchObject({ page: 0, size: 10, totalElements: 3, totalPages: 1 })
  })

  it('searches name and target URL, ignoring case and surrounding spaces', () => {
    expect(ids(queryMonitors(monitors, { search: '  ORDERS ' }))).toEqual(['m3'])
    expect(ids(queryMonitors(monitors, { search: 'search-api.example' }))).toEqual(['m2'])
  })

  it('filters by status and enabled flag (boolean or string)', () => {
    expect(ids(queryMonitors(monitors, { status: 'DOWN' }))).toEqual(['m3'])
    expect(ids(queryMonitors(monitors, { enabled: false }))).toEqual(['m2'])
    expect(ids(queryMonitors(monitors, { enabled: 'true' }))).toEqual(['m1', 'm3'])
  })

  it.each([
    [{ status: 'BROKEN' }, 'status'],
    [{ page: -1 }, 'page'],
    [{ size: 0 }, 'size'],
    [{ size: 101 }, 'size'],
    [{ page: '1.5' }, 'page'],
    [{ enabled: 'yes' }, 'enabled'],
  ])('rejects invalid parameters %o with 400', (params, name) => {
    expect(() => queryMonitors(monitors, params)).toThrow(
      expect.objectContaining({ status: 400, detail: expect.stringContaining(`"${name}"`) }),
    )
  })
})

describe('queryIncidents', () => {
  it('defaults to newest first with id tie-break', () => {
    expect(ids(queryIncidents(incidents))).toEqual(['a', 'b', 'c'])
  })

  it('sorts oldest first keeping the ascending id tie-break', () => {
    expect(ids(queryIncidents(incidents, { sort: 'openedAt,asc' }))).toEqual(['c', 'a', 'b'])
  })

  it('filters by status and monitor', () => {
    expect(ids(queryIncidents(incidents, { status: 'OPEN' }))).toEqual(['a'])
    expect(ids(queryIncidents(incidents, { monitorId: 'm1' }))).toEqual(['b', 'c'])
  })

  it('rejects sort values outside the allowlist', () => {
    expect(() => queryIncidents(incidents, { sort: 'title,asc' })).toThrow(
      expect.objectContaining({ status: 400 }),
    )
  })
})

describe('parseRange', () => {
  it('defaults to 24h and rejects unknown ranges', () => {
    expect(parseRange(undefined)).toBe('24h')
    expect(parseRange('7d')).toBe('7d')
    expect(() => parseRange('1y')).toThrow(expect.objectContaining({ status: 400 }))
  })
})
