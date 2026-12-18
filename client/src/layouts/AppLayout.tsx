import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import WorkspaceNav from '../components/Sidebar'
import Brand from '../components/Brand'
import ThemeToggle from '../components/ThemeToggle'
import Button from '../components/Button'

function AppLayout() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 md:min-h-16 md:flex-nowrap">
          <Link to="/dashboard" aria-label="NOVA dashboard">
            <Brand />
          </Link>

          <WorkspaceNav />

          <div className="flex min-w-0 items-center gap-2">
            {user && (
              <Link to="/profile" className="hidden min-w-0 items-center gap-2 text-sm font-medium text-secondary hover:text-ink sm:flex">
                <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-32 truncate lg:inline">{user.name}</span>
              </Link>
            )}

            <ThemeToggle />
            <Button type="button" variant="secondary" onClick={handleLogout}>Logout</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto min-w-0 max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>
    </div>
  )
}

export default AppLayout
