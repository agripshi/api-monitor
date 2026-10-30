import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { Button } from '../ui/Button.jsx'
import { Icon } from '../ui/Icon.jsx'

/**
 * Global "Refresh" action: marks every cached query as stale, so the queries used by the
 * current page are fetched again. useIsFetching() counts requests in flight (including
 * background polling) and drives the busy state.
 */
export function RefreshButton({ className }) {
  const queryClient = useQueryClient()
  const isFetching = useIsFetching() > 0

  return (
    <Button
      variant="secondary"
      size="sm"
      className={className}
      icon={<Icon name="refresh" size={16} />}
      isLoading={isFetching}
      onClick={() => queryClient.invalidateQueries()}
    >
      {isFetching ? 'Refreshing…' : 'Refresh'}
    </Button>
  )
}
