import { useRef } from 'react'
import { Button } from './Button.jsx'
import { Modal } from './Modal.jsx'

/**
 * Yes/no question built on Modal. The Cancel button gets the initial focus, so pressing
 * Enter right after the dialog opens never confirms a destructive action by accident.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  isLoading = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null)

  return (
    <Modal
      title={title}
      onClose={isLoading ? () => {} : onCancel}
      initialFocusRef={cancelRef}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" disabled={isLoading} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={tone} isLoading={isLoading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  )
}
