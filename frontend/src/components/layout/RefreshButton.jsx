import { useRefresh } from '../../hooks/refreshContext.js'
import { Button } from '../ui/Button.jsx'
import { Icon } from '../ui/Icon.jsx'

/**
 * Global "Refresh" action: increments the counter of the RefreshContext, so every request
 * of the current page (useFetch) runs again. See hooks/refreshContext.js.
 */
export function RefreshButton({ className }) {
  const { refresh } = useRefresh()

  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      icon={<Icon name="refresh" size={16} />}
      onClick={refresh}
    >
      Refresh
    </Button>
  )
}
