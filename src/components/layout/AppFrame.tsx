import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import TabBar from './TabBar'
import { useApp } from '../../state/AppState'
import { ErrorState, LoadingScreen } from '../ui/States'

/** Mobile frame: full-bleed on phones, a centred 430px card on desktop. */
export default function AppFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const { status, error, reload, user, toast } = useApp()
  const onWelcome = pathname === '/welcome'
  const signedIn = status === 'ready' && !!user && !onWelcome

  return (
    <div className="min-h-dvh sm:py-6">
      <div className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col overflow-hidden bg-surface sm:min-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:shadow-[0_8px_40px_rgba(0,0,0,0.10)]">
        {signedIn && (
          <Link
            to="/settings"
            className="flex min-h-11 items-center justify-between bg-subtle px-4 text-[13px] text-muted"
          >
            <span>
              Demo · signed in as <strong className="font-semibold text-ink">{user.name}</strong>
            </span>
            <span className="font-semibold text-ink underline underline-offset-2">Switch</span>
          </Link>
        )}
        <main className="flex flex-1 flex-col">
          {status === 'loading' ? <LoadingScreen /> : status === 'error' ? <ErrorState message={error} onRetry={reload} /> : children}
        </main>
        {signedIn && <TabBar />}
        {toast && (
          <div
            role="status"
            className="fixed inset-x-4 bottom-24 z-[60] mx-auto w-fit max-w-[400px] animate-fade-in rounded-full bg-ink px-5 py-3 text-center text-[15px] font-medium text-white shadow-lg"
          >
            {toast}
          </div>
        )}
      </div>
    </div>
  )
}
