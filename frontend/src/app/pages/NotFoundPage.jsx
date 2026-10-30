import { PageHeader } from '../../components/layout/PageHeader.jsx'
import { ButtonLink, Card, EmptyState } from '../../components/ui'

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Card>
        <EmptyState
          title="This page doesn't exist"
          description="Check the address or go back to the dashboard."
          icon="info"
          action={<ButtonLink to="/dashboard">Go to dashboard</ButtonLink>}
        />
      </Card>
    </>
  )
}
