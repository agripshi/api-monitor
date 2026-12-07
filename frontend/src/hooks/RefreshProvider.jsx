import { useState } from 'react'
import { RefreshContext } from './refreshContext.js'

/** Holds the refresh counter described in refreshContext.js. */
export function RefreshProvider({ children }) {
  const [refreshToken, setRefreshToken] = useState(0)
  const value = { refreshToken, refresh: () => setRefreshToken((token) => token + 1) }
  return <RefreshContext.Provider value={value}>{children}</RefreshContext.Provider>
}
