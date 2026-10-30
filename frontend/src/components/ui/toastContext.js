import { createContext, useContext } from 'react'

/**
 * Toasts are the one place where Context is justified (spec §7): any component, at any depth,
 * must be able to announce "saved" without passing callbacks through every layer in between.
 * The Provider lives in ToastProvider.jsx; components only use the `useToast()` hook.
 */
export const ToastContext = createContext(null)

/** Returns `{ showToast({ message, tone }) }`. Must be used under <ToastProvider>. */
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside <ToastProvider>.')
  return context
}
