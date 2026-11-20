import { useState } from 'react'
import { ArrowLeft, Check, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Badge from '../components/ui/Badge'

const swatches = [
  ['ink', 'bg-ink'],
  ['surface', 'bg-surface'],
  ['subtle', 'bg-subtle'],
  ['line', 'bg-line'],
  ['muted', 'bg-muted'],
  ['match', 'bg-match'],
  ['match-strong', 'bg-match-strong'],
  ['match-soft', 'bg-match-soft'],
  ['flex', 'bg-flex'],
  ['flex-soft', 'bg-flex-soft'],
] as const

/** Internal page to eyeball design tokens. Not linked from the final app. */
export default function Styleguide() {
  const [chip, setChip] = useState('Today')
  return (
    <div className="flex animate-fade-in flex-col gap-8 px-4 py-6">
      <Link to="/" className="inline-flex min-h-11 items-center gap-1 self-start font-medium">
        <ArrowLeft size={18} aria-hidden /> Back
      </Link>

      <section>
        <h1 className="text-[28px] font-extrabold">Design tokens</h1>
        <p className="text-muted">Monochrome base, green only for matches, amber for flexible.</p>
      </section>

      <section aria-labelledby="sg-colors">
        <h2 id="sg-colors" className="mb-3 text-lg font-bold">Colours</h2>
        <ul className="grid grid-cols-5 gap-3">
          {swatches.map(([name, cls]) => (
            <li key={name} className="flex flex-col items-center gap-1">
              <span className={`h-11 w-11 rounded-full border border-line ${cls}`} />
              <span className="text-center text-[13px] leading-tight text-muted">{name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sg-type" className="flex flex-col gap-1">
        <h2 id="sg-type" className="mb-2 text-lg font-bold">Type</h2>
        <p className="text-[28px] font-extrabold tracking-[-0.02em]">Heading 800</p>
        <p className="text-xl font-bold tracking-[-0.02em]">Heading 700</p>
        <p>Body 15px. Leaving between 4:30 PM and 6:00 PM.</p>
        <p className="tabular text-lg font-semibold">10:05 PM · 11:40 AM · 1 h 20 min</p>
        <p className="text-[13px] text-muted">Small 13px, the minimum.</p>
      </section>

      <section aria-labelledby="sg-chips" className="flex flex-col gap-3">
        <h2 id="sg-chips" className="text-lg font-bold">Chips and badges</h2>
        <div className="flex flex-wrap gap-2">
          {['Today', 'Tomorrow', 'Pick date'].map((c) => (
            <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>
              {c}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="match">
            <Check size={14} aria-hidden /> Perfect match
          </Badge>
          <Badge tone="flex">
            <Clock size={14} aria-hidden /> You'd leave 40 min earlier
          </Badge>
          <Badge>2 seats left</Badge>
        </div>
      </section>

      <section aria-labelledby="sg-buttons" className="flex flex-col gap-3">
        <h2 id="sg-buttons" className="text-lg font-bold">Buttons</h2>
        <Button>Find people going my way</Button>
        <Button variant="success">Request to share</Button>
        <Button variant="secondary">Cancel</Button>
        <Button disabled>Disabled</Button>
      </section>

      <section aria-labelledby="sg-card">
        <h2 id="sg-card" className="mb-3 text-lg font-bold">Card</h2>
        <div className="rounded-[var(--radius-card)] border border-line p-4">
          <p className="font-semibold">Card, 14px radius</p>
          <p className="text-muted">Surfaces are white with a light grey border.</p>
        </div>
      </section>
    </div>
  )
}
