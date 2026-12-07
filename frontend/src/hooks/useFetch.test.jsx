import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RefreshProvider } from './RefreshProvider.jsx'
import { useRefresh } from './refreshContext.js'
import { useFetch } from './useFetch.js'

const wrapper = RefreshProvider

describe('useFetch', () => {
  it('goes from pending to data', async () => {
    const fetcher = vi.fn().mockResolvedValue('hello')
    const { result } = renderHook(() => useFetch(fetcher, { id: 1 }), { wrapper })

    expect(result.current.isPending).toBe(true)
    await waitFor(() => expect(result.current.data).toBe('hello'))
    expect(result.current.isPending).toBe(false)
    expect(fetcher).toHaveBeenCalledWith({ id: 1 }, expect.any(AbortSignal))
  })

  it('reports an error and keeps older data when a reload fails', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce('first').mockRejectedValueOnce(new Error('down'))
    const { result } = renderHook(() => useFetch(fetcher, 'a'), { wrapper })
    await waitFor(() => expect(result.current.data).toBe('first'))

    act(() => result.current.refetch())
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBe('first')
  })

  it('keeps previous data while new arguments load only with keepPrevious', async () => {
    let finish
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('page 0')
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    const { result, rerender } = renderHook(
      ({ page }) => useFetch(fetcher, page, { keepPrevious: true }),
      { wrapper, initialProps: { page: 0 } },
    )
    await waitFor(() => expect(result.current.data).toBe('page 0'))

    rerender({ page: 1 })
    expect(result.current.data).toBe('page 0')
    expect(result.current.isUpdating).toBe(true)
    finish('page 1')
    await waitFor(() => expect(result.current.data).toBe('page 1'))
    expect(result.current.isUpdating).toBe(false)
  })

  it('ignores the answer of a request replaced by newer arguments', async () => {
    const resolvers = {}
    const fetcher = vi.fn((id) => new Promise((resolve) => (resolvers[id] = resolve)))
    const { result, rerender } = renderHook(({ id }) => useFetch(fetcher, id), {
      wrapper,
      initialProps: { id: 'old' },
    })
    rerender({ id: 'new' })
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2))

    resolvers.new('new data')
    await waitFor(() => expect(result.current.data).toBe('new data'))
    resolvers.old('old data')
    await act(async () => {})
    expect(result.current.data).toBe('new data')
  })

  it('does not show data of other arguments when a new request fails', async () => {
    const fetcher = vi.fn(async ({ id }) => {
      if (id === 2) throw new Error('boom')
      return { id }
    })
    const { result, rerender } = renderHook(({ id }) => useFetch(fetcher, { id }), {
      wrapper,
      initialProps: { id: 1 },
    })
    await waitFor(() => expect(result.current.data).toEqual({ id: 1 }))
    rerender({ id: 2 })
    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.data).toBeUndefined()
  })

  it('runs again when the global refresh is triggered', async () => {
    const fetcher = vi.fn().mockResolvedValue('x')
    const { result } = renderHook(() => ({ fetch: useFetch(fetcher, null), ctx: useRefresh() }), {
      wrapper,
    })
    await waitFor(() => expect(result.current.fetch.data).toBe('x'))

    act(() => result.current.ctx.refresh())
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2))
  })
})
