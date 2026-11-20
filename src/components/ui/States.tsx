import type { ReactNode } from 'react'
import { RefreshCw, TriangleAlert, type LucideIcon } from 'lucide-react'
import Button from './Button'

export function EmptyState({
  Icon,
  title,
  body,
  action,
}: {
  Icon: LucideIcon
  title: string
  body?: string
  action?: ReactNode
}) {
  return (
    <div className="flex animate-fade-in flex-col items-center gap-3 px-6 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-subtle">
        <Icon size={26} aria-hidden />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {body && <p className="max-w-[20rem] text-muted">{body}</p>}
      {action && <div className="mt-1 w-full max-w-[20rem]">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
        <TriangleAlert size={26} aria-hidden />
      </div>
      <h2 className="text-lg font-bold">Something went wrong</h2>
      <p className="max-w-[20rem] text-muted">{message ?? 'Please try again.'}</p>
      {onRetry && (
        <div className="w-full max-w-[20rem]">
          <Button variant="secondary" onClick={onRetry}>
            <RefreshCw size={18} aria-hidden /> Try again
          </Button>
        </div>
      )}
    </div>
  )
}

export function LoadingScreen() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-1 flex-col gap-4 p-4">
      <div className="h-8 w-40 animate-pulse rounded-lg bg-subtle" />
      <div className="h-14 animate-pulse rounded-xl bg-subtle" />
      <div className="h-32 animate-pulse rounded-[14px] bg-subtle" />
      <div className="h-32 animate-pulse rounded-[14px] bg-subtle" />
    </div>
  )
}
