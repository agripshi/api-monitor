import { useParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, EmptyState } from '../../../components/ui'
import { MonitorLoader } from '../components/MonitorLoader.jsx'

// One page component serves both /monitors/new and /monitors/:monitorId/edit.
// Placeholder: the controlled form, validation and mutations are delivered in M3.
export function MonitorFormPage() {
  const { monitorId } = useParams()

  if (!monitorId) return <FormPlaceholder title="Create monitor" backTo="/monitors" />

  return (
    <MonitorLoader monitorId={monitorId}>
      {(monitor) => (
        <FormPlaceholder title={`Edit ${monitor.name}`} backTo={`/monitors/${monitor.id}`} />
      )}
    </MonitorLoader>
  )
}

function FormPlaceholder({ title, backTo }) {
  return (
    <>
      <PageHeader title={title} description="Simulated monitor; no outbound network requests." />
      <Card>
        <EmptyState
          title="Monitor form not available yet"
          description="Creating and editing monitors is planned for milestone M3. The current demo data is read-only."
          icon="info"
          action={
            <ButtonLink to={backTo} variant="secondary">
              Go back
            </ButtonLink>
          }
        />
      </Card>
    </>
  )
}
