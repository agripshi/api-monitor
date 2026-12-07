import { useState } from 'react'

/**
 * Wraps a write request (POST / PATCH / DELETE) and tracks its state.
 * `run(...args)` calls `action(...args)`, resolves with its result and re-throws its error
 * so the caller can react (navigate, show a message). `isPending` / `isError` drive the UI.
 */
export function useAction(action) {
  const [state, setState] = useState({ isPending: false, isError: false, error: null })

  const run = async (...args) => {
    setState({ isPending: true, isError: false, error: null })
    try {
      const result = await action(...args)
      setState({ isPending: false, isError: false, error: null })
      return result
    } catch (error) {
      setState({ isPending: false, isError: true, error })
      throw error
    }
  }

  return { ...state, run }
}
