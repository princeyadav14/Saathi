import type { ReactNode } from 'react'

export const inputClass =
  'h-12 w-full rounded-xl border border-line bg-surface px-3 text-[15px] text-ink placeholder:text-muted hover:border-ink'

/** Label + control + hint/error. Every input in the app goes through this so labels are never missing. */
export default function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[15px] font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[13px] text-muted">{hint}</p>
      ) : null}
    </div>
  )
}
