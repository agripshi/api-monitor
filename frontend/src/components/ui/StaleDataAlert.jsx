import { Alert } from './Alert.jsx'
import { Button } from './Button.jsx'

/**
 * Warning for a TanStack Query result whose background refetch failed while older data is
 * still on screen. Renders nothing in every other state, so it can be placed unconditionally.
 */
export function StaleDataAlert({
  query,
  children = 'This data could not be refreshed. Showing the last loaded data.',
}) {
  if (!query.isError || query.data === undefined) return null
  return (
    <Alert
      tone="warning"
      action={
        <Button variant="secondary" size="sm" onClick={() => query.refetch()}>
          Try again
        </Button>
      }
    >
      {children}
    </Alert>
  )
}
