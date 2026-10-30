import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cx } from '../../lib/cx.js'
import { Button } from './Button.jsx'
import { Icon } from './Icon.jsx'
import { ToastContext } from './toastContext.js'
import styles from './Toast.module.css'

const DEFAULT_DURATION_MS = 5000

function Toast({ toast, onDismiss }) {
  // A timer is an external system: start it on mount, clear it on unmount (effect + cleanup).
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), toast.durationMs)
    return () => clearTimeout(timer)
  }, [toast.id, toast.durationMs, onDismiss])

  return (
    <li className={cx(styles.toast, styles[toast.tone])}>
      <p className={styles.message}>{toast.message}</p>
      <Button
        variant="ghost"
        size="sm"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      >
        <Icon name="close" size={14} />
      </Button>
    </li>
  )
}

/** Holds the toast list and renders it in a polite live region (screen readers announce it). */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    ({ message, tone = 'success', durationMs = DEFAULT_DURATION_MS }) => {
      nextId.current += 1
      const toast = { id: nextId.current, message, tone, durationMs }
      setToasts((current) => [...current, toast])
    },
    [],
  )

  // Stable value: consumers re-render only when the context value changes identity.
  const value = useMemo(() => ({ showToast }), [showToast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ul className={styles.region} aria-live="polite" aria-label="Notifications">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </ul>
    </ToastContext.Provider>
  )
}
