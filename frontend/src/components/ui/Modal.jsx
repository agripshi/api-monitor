import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Button } from './Button.jsx'
import { Icon } from './Icon.jsx'
import styles from './Modal.module.css'

const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

/**
 * Accessible modal dialog: role="dialog" + aria-modal, labelled by its title.
 * - Focus moves into the dialog when it opens and returns to the opener when it closes.
 * - Tab / Shift+Tab are kept inside the dialog; Escape and a click on the backdrop close it.
 * `initialFocusRef` lets destructive dialogs start on the safe button.
 * It renders in a portal (document.body), so no parent CSS (overflow, z-index) can clip it.
 */
export function Modal({ title, onClose, initialFocusRef, footer, children }) {
  const titleId = useId()
  const dialogRef = useRef(null)

  // Focus management happens outside React's render: an effect is the right tool.
  useEffect(() => {
    const opener = document.activeElement
    const dialog = dialogRef.current
    const target = initialFocusRef?.current ?? dialog.querySelector(FOCUSABLE) ?? dialog
    target.focus()
    return () => opener?.focus?.()
  }, [initialFocusRef])

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onClose()
      return
    }
    if (event.key !== 'Tab') return
    const focusable = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  return createPortal(
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={styles.dialog}
        onKeyDown={handleKeyDown}
      >
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <Button variant="ghost" size="sm" aria-label="Close dialog" onClick={onClose}>
            <Icon name="close" size={16} />
          </Button>
        </header>
        <div className={styles.body}>{children}</div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
