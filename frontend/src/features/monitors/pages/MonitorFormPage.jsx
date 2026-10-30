import { useNavigate, useParams } from 'react-router'
import { PageHeader } from '../../../components/layout/PageHeader.jsx'
import { useToast } from '../../../components/ui'
import { useCreateMonitor, useUpdateMonitor } from '../hooks/useMonitorMutations.js'
import { MonitorForm } from '../components/MonitorForm.jsx'
import { MonitorLoader } from '../components/MonitorLoader.jsx'

// One page component serves both /monitors/new and /monitors/:monitorId/edit.
export function MonitorFormPage() {
  const { monitorId } = useParams()

  if (!monitorId) return <CreateMonitor />

  return (
    <MonitorLoader monitorId={monitorId}>
      {(monitor) => <EditMonitor monitor={monitor} />}
    </MonitorLoader>
  )
}

function CreateMonitor() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const createMonitor = useCreateMonitor()

  // mutateAsync returns a promise: the form awaits it and keeps its values if it rejects.
  const handleSubmit = async (payload) => {
    const created = await createMonitor.mutateAsync(payload)
    showToast({ message: `Monitor "${created.name}" created.` })
    navigate(`/monitors/${created.id}`)
  }

  return (
    <>
      <PageHeader
        title="Create monitor"
        description="Simulated monitor; no outbound network requests."
      />
      <MonitorForm
        submitLabel="Create monitor"
        onSubmit={handleSubmit}
        onCancel={() => navigate('/monitors')}
      />
    </>
  )
}

function EditMonitor({ monitor }) {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const updateMonitor = useUpdateMonitor(monitor.id)
  const backTo = `/monitors/${monitor.id}`

  const handleSubmit = async (payload) => {
    await updateMonitor.mutateAsync(payload)
    showToast({ message: 'Monitor updated.' })
    navigate(backTo)
  }

  return (
    <>
      <PageHeader
        title={`Edit ${monitor.name}`}
        description="Simulated monitor; no outbound network requests."
      />
      <MonitorForm
        monitor={monitor}
        submitLabel="Save changes"
        onSubmit={handleSubmit}
        onCancel={() => navigate(backTo)}
      />
    </>
  )
}
