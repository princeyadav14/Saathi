import MatchCard from './MatchCard'
import { targetKey, type Match } from '../lib/matching'

/** "Perfect matches" first, then "Flexible matches". The caller handles the empty state. */
export default function MatchList({
  matches,
  myToPlaceId,
  requestedKeys,
  onRequest,
}: {
  matches: Match[]
  myToPlaceId: string
  requestedKeys?: Set<string>
  onRequest: (m: Match) => void
}) {
  const perfect = matches.filter((m) => m.kind === 'perfect')
  const flexible = matches.filter((m) => m.kind === 'flexible')
  const section = (title: string, hint: string, list: Match[]) =>
    list.length > 0 && (
      <section aria-label={title} className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-bold">
            {title} <span className="tabular text-muted">({list.length})</span>
          </h2>
          <p className="text-[13px] text-muted">{hint}</p>
        </div>
        {list.map((m) => (
          <MatchCard
            key={targetKey(m)}
            match={m}
            myToPlaceId={myToPlaceId}
            requested={requestedKeys?.has(targetKey(m))}
            onAction={() => onRequest(m)}
          />
        ))}
      </section>
    )
  return (
    <div className="flex flex-col gap-6">
      {section('Perfect matches', 'Your times overlap. Nobody has to change.', perfect)}
      {section('Flexible matches', 'Someone leaves a bit earlier or later. The change is shown on each card.', flexible)}
    </div>
  )
}
