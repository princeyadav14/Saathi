import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  /** Tighter padding for rows that must stay on one line (still a 44px tap target). */
  compact?: boolean
}

/** Pill chip with a 44px tap target. */
export default function Chip({ selected = false, compact = false, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border text-[15px] ${compact ? 'min-w-11 shrink-0 justify-center px-2.5' : 'px-4'} font-medium transition-colors duration-150 ${
        selected ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-ink'
      } ${className}`}
      {...rest}
    />
  )
}
