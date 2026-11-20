import { Minus, Plus } from 'lucide-react'

export default function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  const btn =
    'flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface hover:border-ink disabled:cursor-not-allowed disabled:opacity-40'
  return (
    <div role="group" aria-label={label} className="flex items-center gap-4">
      <button type="button" className={btn} aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={18} aria-hidden />
      </button>
      <output aria-live="polite" aria-label={`${label}: ${value}`} className="tabular min-w-6 text-center text-xl font-bold">
        {value}
      </output>
      <button type="button" className={btn} aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={18} aria-hidden />
      </button>
    </div>
  )
}
