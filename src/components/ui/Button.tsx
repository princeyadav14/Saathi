import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'success' | 'ghost'

const styles: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-[#262626]',
  secondary: 'bg-subtle text-ink hover:bg-line',
  success: 'bg-match-strong text-white hover:bg-match-ink',
  ghost: 'bg-transparent text-ink hover:bg-subtle',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  block?: boolean
}

/** Full-width 52px primary button by default (CLAUDE.md §8). */
export default function Button({ variant = 'primary', block = true, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      className={`inline-flex h-[52px] items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
        block ? 'w-full' : ''
      } ${styles[variant]} ${className}`}
      {...rest}
    />
  )
}
