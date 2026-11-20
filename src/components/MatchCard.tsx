import { ArrowRight, Check, Clock, Route, Users } from 'lucide-react'
import Avatar from './ui/Avatar'
import Badge from './ui/Badge'
import Button from './ui/Button'
import { useApp } from '../state/AppState'
import { PLACES_BY_ID } from '../config/places'
import type { Match } from '../lib/matching'
import type { Trip } from '../data/types'
import { seatsLeft } from '../lib/rides'
import {
  compromiseText,
  formatDate,
  formatSpan,
  formatTime,
  peopleText,
  routeText,
  seatsText,
  vehicleText,
} from '../lib/format'

/** One result: a person's trip ("Request to share") or a ride with free seats ("Join ride"). */
export default function MatchCard({
  match,
  myToPlaceId,
  requested,
  onAction,
}: {
  match: Match
  myToPlaceId: string
  /** I already have a pending request to this target. */
  requested?: boolean
  onAction: () => void
}) {
  const { db } = useApp()
  const target = match.target
  const trips: Trip[] = target.type === 'ride' ? target.trips : [target.trip]
  const lead = trips[0]!
  const userOf = (id: string) => db.users.find((u) => u.id === id)
  const names = trips.map((t) => userOf(t.userId)?.name ?? 'Someone')
  const firstNames = names.map((n) => n.split(' ')[0])
  const owner = userOf(lead.userId)
  const from = PLACES_BY_ID[lead.fromPlaceId]
  const to = PLACES_BY_ID[lead.toPlaceId]

  const title = target.type === 'ride' ? `Ride with ${firstNames.join(' + ')}` : (names[0] ?? '')
  const sub =
    target.type === 'ride'
      ? `${peopleText(target.ride.totalPeople)} so far`
      : `${owner?.hall ?? ''} · ${peopleText(lead.groupSize)}`
  const timeLine =
    target.type === 'ride'
      ? `Ride meets ${formatTime(target.ride.meetingTime)}, ${formatDate(target.ride.meetingTime)}`
      : `Leaves ${formatSpan(lead.windowStart, lead.windowEnd)}`
  const seatsNow = target.type === 'ride' ? seatsLeft(target.ride) : 0
  const actionLabel =
    target.type === 'ride' ? `Join ride (${seatsText(seatsNow)})` : 'Request to share'

  return (
    <article
      aria-label={`${match.kind === 'perfect' ? 'Perfect' : 'Flexible'} match: ${title}`}
      className="animate-fade-in rounded-[var(--radius-card)] border border-line bg-surface p-4"
    >
      <div className="flex items-start gap-3">
        <Avatar name={names[0] ?? '?'} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[17px] font-bold">{title}</h3>
          <p className="flex items-center gap-1.5 text-[15px] text-muted">
            {target.type === 'ride' ? <Users size={15} aria-hidden /> : null}
            {sub}
          </p>
        </div>
        {match.kind === 'perfect' ? (
          <Badge tone="match">
            <Check size={14} aria-hidden /> Perfect match
          </Badge>
        ) : (
          <Badge tone="flex">
            <Clock size={14} aria-hidden /> Flexible
          </Badge>
        )}
      </div>

      <dl className="mt-3 flex flex-col gap-1.5 text-[15px]">
        <div className="flex items-center gap-2 font-semibold">
          <dt className="sr-only">Route</dt>
          <dd className="flex items-center gap-2">
            {from?.shortName} <ArrowRight size={16} aria-hidden /> {to?.shortName}
          </dd>
        </div>
        <div className="tabular text-muted">
          <dt className="sr-only">Time</dt>
          <dd>{timeLine}</dd>
        </div>
        <div className={match.kind === 'perfect' ? 'font-medium text-match-ink' : 'font-medium text-flex-ink'}>
          <dt className="sr-only">Compromise</dt>
          <dd>{compromiseText(match)}</dd>
        </div>
        <div className="tabular">
          <dt className="sr-only">Meeting time</dt>
          <dd>
            Meet {formatTime(match.meetingTime)}, {formatDate(match.meetingTime)}
          </dd>
        </div>
        <div className="flex items-start gap-2 text-muted">
          <Route size={16} className="mt-1 shrink-0" aria-hidden />
          <dt className="sr-only">Drop order</dt>
          <dd>{routeText(match.dropOrder, myToPlaceId, PLACES_BY_ID)}</dd>
        </div>
        <div className="text-muted">
          <dt className="sr-only">Vehicle</dt>
          <dd>
            {vehicleText(match.vehicleNeeded)} · {seatsText(match.seatsLeftAfter)} after you join
          </dd>
        </div>
      </dl>

      <div className="mt-4">
        <Button size="sm" variant="secondary" disabled={requested} onClick={onAction}>
          {requested ? 'Request sent' : actionLabel}
        </Button>
      </div>
    </article>
  )
}
