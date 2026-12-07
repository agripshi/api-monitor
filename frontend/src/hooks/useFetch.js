import { useContext, useEffect, useState } from 'react'
import { RefreshContext } from './refreshContext.js'

const isAbortError = (error) => error?.name === 'AbortError'

/**
 * Loads data when a component appears and again whenever `args` change.
 * It is built only from basic hooks, so it shows how data fetching works in React:
 *
 *   1. `useState` stores the last result (data or error).
 *   2. `useEffect` starts the request after rendering and cancels it (AbortController)
 *      when the component unmounts or the arguments change.
 *   3. The "Refresh" token from the RefreshContext re-runs the effect on demand.
 *
 * - `fetcher(args, signal)` must be a stable function defined outside the component.
 * - `args` must be JSON-serialisable (it is compared by value through its JSON string).
 * - `keepPrevious`: keep showing the previous data while new arguments load (pagination).
 *
 * Returns { data, error, isPending, isError, isUpdating, refetch }:
 *   isPending  = first load, nothing to show yet;
 *   isError    = the last request failed (`data` may still hold older data);
 *   isUpdating = old data is on screen while a newer request is running.
 */
export function useFetch(fetcher, args, { keepPrevious = false } = {}) {
  const { refreshToken } = useContext(RefreshContext)
  const [localReload, setLocalReload] = useState(0)
  const [result, setResult] = useState({
    dataArgsKey: null,
    requestKey: null,
    data: undefined,
    error: null,
  })

  const argsKey = JSON.stringify(args ?? null)
  const requestKey = `${argsKey}#${refreshToken}#${localReload}`

  useEffect(() => {
    const controller = new AbortController()
    fetcher(JSON.parse(argsKey) ?? undefined, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted)
          setResult({ dataArgsKey: argsKey, requestKey, data, error: null })
      },
      (error) => {
        if (controller.signal.aborted || isAbortError(error)) return
        // A failed reload keeps the previous data, so the screen can show it with a warning.
        setResult((previous) => ({ ...previous, requestKey, error }))
      },
    )
    return () => controller.abort()
  }, [fetcher, argsKey, requestKey])

  const isSettled = result.requestKey === requestKey
  const hasData = result.data !== undefined && (keepPrevious || result.dataArgsKey === argsKey)
  const data = hasData ? result.data : undefined
  const isError = isSettled && result.error !== null

  return {
    data,
    error: isError ? result.error : null,
    isPending: !hasData && !isError,
    isError,
    isUpdating: hasData && !isSettled,
    refetch: () => setLocalReload((count) => count + 1),
  }
}
