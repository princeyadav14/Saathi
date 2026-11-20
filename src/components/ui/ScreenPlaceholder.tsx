import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

/** Temporary body for screens that later phases will build. */
export default function ScreenPlaceholder({
  title,
  Icon,
  phase,
  children,
}: {
  title: string
  Icon: LucideIcon
  phase: number
  children?: ReactNode
}) {
  return (
    <div className="flex flex-1 animate-fade-in flex-col px-4 pt-6 pb-6">
      <h1 className="text-[28px] font-extrabold">{title}</h1>
      <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subtle">
          <Icon size={26} aria-hidden />
        </div>
        <p className="max-w-[18rem] text-muted">Being built in Phase {phase}.</p>
        {children}
      </div>
    </div>
  )
}
