import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ConfirmDialog, Modal, ToastProvider, useToast } from './index.js'

describe('Modal / ConfirmDialog', () => {
  it('is an accessible dialog that focuses Cancel first and closes on Escape', async () => {
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render(
      <ConfirmDialog
        title="Archive?"
        message="Sure?"
        confirmLabel="Archive"
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />,
    )

    const dialog = screen.getByRole('dialog', { name: 'Archive?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('keeps Tab inside the dialog and restores focus to the opener', async () => {
    const user = userEvent.setup()
    function Harness() {
      return (
        <>
          <button>Open</button>
          <Modal title="Title" onClose={() => {}} footer={<button>Last</button>}>
            body
          </Modal>
        </>
      )
    }
    const { unmount } = render(<Harness />)
    const close = screen.getByRole('button', { name: 'Close dialog' })
    expect(close).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
    await user.tab()
    expect(close).toHaveFocus()
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus()
    unmount()
  })

  it('does not confirm or close while loading', async () => {
    const onCancel = vi.fn()
    const user = userEvent.setup()
    render(
      <ConfirmDialog title="T" message="M" isLoading onConfirm={vi.fn()} onCancel={onCancel} />,
    )
    await user.keyboard('{Escape}')
    expect(onCancel).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
  })
})

describe('Toast', () => {
  afterEach(() => vi.useRealTimers())

  function Trigger() {
    const { showToast } = useToast()
    return <button onClick={() => showToast({ message: 'Saved!' })}>Go</button>
  }

  it('shows a message in a live region, dismisses on click and after the timeout', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Go' }))
    expect(screen.getByText('Saved!')).toBeInTheDocument()
    expect(screen.getByLabelText('Notifications')).toHaveAttribute('aria-live', 'polite')
    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Go' }))
    act(() => vi.advanceTimersByTime(5100))
    expect(screen.queryByText('Saved!')).not.toBeInTheDocument()
  })

  it('throws a helpful error outside the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger />)).toThrow(/ToastProvider/)
    vi.restoreAllMocks()
  })
})
