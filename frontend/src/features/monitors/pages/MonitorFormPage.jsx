import { useParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, EmptyState } from '../../../components/ui'
import { getDemoMonitorById } from '../../../services/mock/demoStore.js'
import { MonitorNotFound } from '../components/MonitorNotFound.jsx'

// One page component serves both /monitors/new and /monitors/:monitorId/edit.
// M1 placeholder: the controlled form, validation and mutations are delivered in M3.
export function MonitorFormPage() {
  const { monitorId } = useParams()
  const isEdit = Boolean(monitorId)
  const monitor = isEdit ? getDemoMonitorById(monitorId) : null

  if (isEdit && !monitor) return <MonitorNotFound />

  const backTo = isEdit ? `/monitors/${monitorId}` : '/monitors'

  return (
    <>
      <PageHeader
        title={isEdit ? `Edit ${monitor.name}` : 'Create monitor'}
        description="Simulated monitor; no outbound network requests."
      />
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
