import { createContext, useContext } from 'react'

/**
 * Context = a value any component can read without passing props through every level.
 * Here: a counter that the "Refresh" button increments. `useFetch` reads it, so every
 * request on screen runs again. The Provider lives in RefreshProvider.jsx.
 */
export const RefreshContext = createContext({ refreshToken: 0, refresh: () => {} })

export function useRefresh() {
  return useContext(RefreshContext)
}
