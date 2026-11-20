import { NavLink } from 'react-router-dom'
import { CirclePlus, Search, Settings as SettingsIcon, Ticket } from 'lucide-react'
import { useApp } from '../../state/AppState'
import { incomingRequests } from '../../lib/rides'

const tabs = [
  { to: '/', label: 'Find', Icon: Search },
  { to: '/post', label: 'Post trip', Icon: CirclePlus },
  { to: '/trips', label: 'My trips', Icon: Ticket },
  { to: '/settings', label: 'Settings', Icon: SettingsIcon },
] as const

export default function TabBar() {
  const { db, user } = useApp()
  const pending = user ? incomingRequests(db, user.id).length : 0
  return (
    <nav aria-label="Main" className="sticky bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-4">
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
                  <span className="relative">
                    <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} aria-hidden />
                    {to === '/trips' && pending > 0 && (
                      <span
                        aria-label={`${pending} pending request${pending === 1 ? '' : 's'}`}
                        className="tabular absolute -top-1.5 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ink px-1 text-[13px] leading-none font-bold text-white"
                      >
                        {pending}
                      </span>
                    )}
                  </span>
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
