import type { ReactNode } from 'react'

type Tone = 'match' | 'flex' | 'neutral' | 'danger'

const tones: Record<Tone, string> = {
  match: 'bg-match-soft text-match-ink',
  flex: 'bg-flex-soft text-flex-ink',
  neutral: 'bg-subtle text-ink',
  danger: 'bg-danger-soft text-danger',
}

export default function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  )
}
