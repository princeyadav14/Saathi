import type { ButtonHTMLAttributes } from 'react'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
}

/** Pill chip with a 44px tap target. */
export default function Chip({ selected = false, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition-colors duration-150 ${
        selected ? 'border-ink bg-ink text-white' : 'border-line bg-surface text-ink hover:border-ink'
      } ${className}`}
      {...rest}
    />
  )
}
