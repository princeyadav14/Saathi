import { NavLink } from 'react-router-dom'
import { CirclePlus, Search, Ticket } from 'lucide-react'

const tabs = [
  { to: '/', label: 'Find', Icon: Search },
  { to: '/post', label: 'Post trip', Icon: CirclePlus },
  { to: '/trips', label: 'My trips', Icon: Ticket },
] as const

export default function TabBar() {
  return (
    <nav aria-label="Main" className="sticky bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-3">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px] font-medium transition-colors duration-150 ${
                  isActive ? 'text-ink' : 'text-muted hover:text-ink'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} aria-hidden />
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
