import { NavLink } from 'react-router-dom'

function WorkspaceNav() {
  const navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Projects', path: '/projects' },
    { label: 'Profile', path: '/profile' },
  ]

  return (
    <nav aria-label="Workspace" className="order-last flex w-full items-center gap-1 md:order-none md:w-auto">
      {navItems.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          className={({ isActive }) =>
            `rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive
              ? 'bg-brand-soft text-brand'
              : 'text-secondary hover:bg-subtle hover:text-ink'
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export default WorkspaceNav
