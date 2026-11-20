import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import TabBar from './TabBar'

/** Mobile frame: full-bleed on phones, a centred 430px card on desktop. */
export default function AppFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const showTabs = pathname !== '/welcome'
  return (
    <div className="min-h-dvh sm:py-6">
      <div className="relative mx-auto flex min-h-dvh max-w-[430px] flex-col overflow-hidden bg-surface sm:min-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:shadow-[0_8px_40px_rgba(0,0,0,0.10)]">
        <main className="flex flex-1 flex-col">{children}</main>
        {showTabs && <TabBar />}
      </div>
    </div>
  )
}
