import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'success' | 'ghost' | 'danger'
type Size = 'md' | 'sm'

const styles: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-[#262626]',
  secondary: 'bg-subtle text-ink hover:bg-line',
  success: 'bg-match-strong text-white hover:bg-match-ink',
  ghost: 'bg-transparent text-ink hover:bg-subtle',
  danger: 'bg-danger-soft text-danger hover:bg-[#fecaca]',
}
const sizes: Record<Size, string> = {
  md: 'h-[52px] px-5 text-base',
  sm: 'h-11 px-4 text-[15px]',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  block?: boolean
}

/** Full-width 52px primary button by default (CLAUDE.md §8); `sm` is the 44px card button. */
export default function Button({ variant = 'primary', size = 'md', block = true, className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${sizes[size]} ${
        block ? 'w-full' : ''
      } ${styles[variant]} ${className}`}
      {...rest}
    />
  )
}
