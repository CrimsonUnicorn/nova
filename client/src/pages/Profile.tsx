import PageTitle from '../components/PageTitle'
import Card from '../components/Card'
import Button from '../components/Button'
import { useAuth } from '../context/AuthContext'

function Profile() {
  const { user, logout } = useAuth()

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle
        title="Profile"
        description="View and manage your account."
      />

      <Card>
        <div className="space-y-7">
          <div className="flex items-center gap-4 border-b border-line pb-6">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xl font-semibold text-brand">
              {user?.name?.charAt(0).toUpperCase() || '?'}
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold text-ink">
                {user?.name || 'Not available'}
              </h2>

              <p className="mt-1 truncate text-sm text-secondary">
                {user?.email || 'Not available'}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Name
              </h2>

              <p className="mt-2 text-sm font-medium text-ink">
                {user?.name || 'Not available'}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-4">
              <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
                Email
              </h2>

              <p className="mt-2 break-all text-sm font-medium text-ink">
                {user?.email || 'Not available'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-canvas p-4">
            <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
              User ID
            </h2>

            <p className="mt-2 break-all font-mono text-sm text-secondary">
              {user?.id || 'Not available'}
            </p>
          </div>

          <div className="border-t border-line pt-6">
            <h2 className="text-sm font-semibold text-ink">
              Account
            </h2>

            <p className="mt-1 text-sm text-secondary">
              Manage your NOVA account session.
            </p>

            <div className="mt-4">
              <Button
                type="button"
                variant="danger"
                onClick={logout}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

export default Profile