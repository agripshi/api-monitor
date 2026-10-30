import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, EmptyState } from '../../../components/ui'

/** Shown for unknown or archived monitor ids (the API will answer 404 for both). */
export function MonitorNotFound() {
  return (
    <>
      <PageHeader title="Monitor not found" />
      <Card>
        <EmptyState
          title="We couldn't find this monitor"
          description="It does not exist or has been archived."
          icon="monitors"
          action={
            <ButtonLink to="/monitors" variant="secondary">
              Back to monitors
            </ButtonLink>
          }
        />
      </Card>
    </>
  )
}
