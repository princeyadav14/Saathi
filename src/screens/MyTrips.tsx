import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Route, Ticket } from 'lucide-react'
import Avatar from '../components/ui/Avatar'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'
import WhatsAppLink from '../components/WhatsAppLink'
import { useApp, useUser } from '../state/AppState'
import { PLACES_BY_ID } from '../config/places'
import type { DbState } from '../data/repository'
import type { Ride, RideRequest, Trip } from '../data/types'
import { rideMembers, rideOfTrip } from '../lib/matching'
import {
  acceptRequest,
  cancelTrip,
  declineRequest,
  incomingRequests,
  requestImpact,
  outgoingRequests,
  requestOwnerId,
  seatsLeft,
} from '../lib/rides'
import { compromiseText, formatDate, formatMeeting, formatSpan, formatTime, peopleText, routeText, seatsText, vehicleText } from '../lib/format'
import { isExpired, leavingSoon } from '../lib/time'
import { routeCompatible } from '../lib/route'
import { vehicleName } from '../lib/format'
import { capacityOf } from '../lib/capacity'

/** Drop order for a ride's members along the fixed route. */
const dropOrderOf = (members: Trip[]): string[] => {
  const r = routeCompatible(members)
  return r.compatible ? r.dropOrder : [...new Set(members.map((m) => m.toPlaceId))]
}

const firstName = (n: string) => n.split(' ')[0] ?? n

export default function MyTrips() {
  const user = useUser()
  const { db, now, apply, notify } = useApp()
  const navigate = useNavigate()

  const userOf = (id: string | undefined) => db.users.find((u) => u.id === id)
  const tripOf = (id: string | undefined) => db.trips.find((t) => t.id === id)

  const mine = db.trips.filter((t) => t.userId === user.id)
  const active = mine
    .filter((t) => t.status !== 'cancelled' && !isExpired(t, now))
    .sort((a, b) => a.windowStart.localeCompare(b.windowStart))
  const past = mine.filter((t) => !active.includes(t)).sort((a, b) => b.windowStart.localeCompare(a.windowStart))
  const incoming = incomingRequests(db, user.id)
  const outgoing = outgoingRequests(db, user.id)

  const answer = (req: RideRequest, accept: boolean) => {
    const who = firstName(userOf(tripOf(req.fromTripId)?.userId)?.name ?? 'They')
    if (accept) {
      const r = apply((s, at) => acceptRequest(s, req.id, user.id, at))
      notify(r.ok ? `Accepted. ${who}'s WhatsApp is now in your ride below.` : r.error)
    } else {
      const r = apply((s) => declineRequest(s, req.id, user.id))
      notify(r.ok ? 'Request declined.' : r.error)
    }
  }

  if (mine.length === 0 && incoming.length === 0 && outgoing.length === 0) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5">
        <h1 className="text-[28px] font-extrabold">My trips</h1>
        <EmptyState
          Icon={Ticket}
          title="You haven't posted a trip yet"
          body="Post one and people going your way can find you, or search first on the Find tab."
          action={<Button onClick={() => navigate('/post')}>Post a trip</Button>}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-8">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold">My trips</h1>
        {incoming.length > 0 && <Badge tone="neutral">{incoming.length} pending</Badge>}
      </header>

      <section aria-label="Requests for you" className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Requests for you</h2>
        {incoming.length === 0 ? (
          <p className="rounded-[var(--radius-card)] bg-subtle p-4 text-[15px] text-muted">
            No requests waiting. When someone asks to share, it shows up here.
          </p>
        ) : (
          incoming.map((req) => (
            <IncomingCard key={req.id} req={req} db={db} now={now} onAnswer={answer} />
          ))
        )}
      </section>

      <section aria-label="Your trips" className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Your trips</h2>
        {active.length === 0 ? (
          <EmptyState
            Icon={Ticket}
            title="No upcoming trips"
            body="Your past and cancelled trips are below."
            action={<Button onClick={() => navigate('/post')}>Post a trip</Button>}
          />
        ) : (
          active.map((t) => <TripCard key={t.id} trip={t} />)
        )}
      </section>

      <section aria-label="Requests you sent" className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Requests you sent</h2>
        {outgoing.length === 0 ? (
          <p className="rounded-[var(--radius-card)] bg-subtle p-4 text-[15px] text-muted">
            You haven't asked anyone yet. Open a trip's matches and tap Request to share.
          </p>
        ) : (
          outgoing.map((req) => <OutgoingCard key={req.id} req={req} db={db} />)
        )}
      </section>

      {past.length > 0 && (
        <details className="rounded-[var(--radius-card)] border border-line p-4">
          <summary className="min-h-11 cursor-pointer text-[15px] font-semibold">Past and cancelled ({past.length})</summary>
          <ul className="mt-2 flex flex-col gap-2">
            {past.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-[15px]">
                <span>
                  {PLACES_BY_ID[t.fromPlaceId]?.shortName} to {PLACES_BY_ID[t.toPlaceId]?.shortName}
                  <span className="tabular block text-[13px] text-muted">{formatSpan(t.windowStart, t.windowEnd)}</span>
                </span>
                <Badge tone="neutral">{t.status === 'cancelled' ? 'Cancelled' : 'Past'}</Badge>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )

}

function IncomingCard({ req, db, now, onAnswer }: { req: RideRequest; db: DbState; now: Date; onAnswer: (r: RideRequest, accept: boolean) => void }) {
  const from = db.trips.find((t) => t.id === req.fromTripId)
  const who = db.users.find((u) => u.id === from?.userId)
  const joining = !!req.rideId
  const impact = requestImpact(db, req)
  if (!from || !who) return null
  return (
    <article aria-label={`Request from ${who.name}`} className="rounded-[var(--radius-card)] border border-ink p-4">
      <div className="flex items-start gap-3">
        <Avatar name={who.name} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold">{who.name}</p>
          <p className="text-[15px] text-muted">
            {who.hall} · {peopleText(from.groupSize)}
          </p>
        </div>
      </div>
      <p className="mt-2 text-[15px]">
        Wants to {joining ? 'join your ride' : 'share a ride with your trip'}:{' '}
        <strong>
          {PLACES_BY_ID[from.fromPlaceId]?.shortName} to {PLACES_BY_ID[from.toPlaceId]?.shortName}
        </strong>
      </p>
      {impact && (
        <div className="mt-2 rounded-[var(--radius-card)] bg-subtle p-3" aria-label="If you accept">
          <p className="tabular text-[17px]" data-testid="impact-line">
            <strong className="font-bold">{formatMeeting(impact.meetingTime, now)}</strong>
            {' · '}
            <span className={`font-medium ${impact.myAdjustmentMin === 0 && impact.theirAdjustmentMin === 0 ? 'text-match-ink' : 'text-flex-ink'}`}>{compromiseText(impact)}</span>
          </p>
          <p className="text-[15px] text-muted" data-testid="impact-vehicle">
            {peopleText(impact.totalPeople)} · {vehicleText(impact.vehicle)} · {seatsText(impact.seatsLeft)}
          </p>
        </div>
      )}
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => onAnswer(req, true)}>
          Accept
        </Button>
        <Button size="sm" variant="secondary" onClick={() => onAnswer(req, false)}>
          Decline
        </Button>
      </div>
    </article>
  )
}

function OutgoingCard({ req, db }: { req: RideRequest; db: DbState }) {
  const target = req.rideId ? db.trips.find((t) => t.id === db.rides.find((r) => r.id === req.rideId)?.hostTripId) : db.trips.find((t) => t.id === req.toTripId)
  const owner = db.users.find((u) => u.id === (target ? requestOwnerId(db, req) : undefined))
  const tone = req.status === 'accepted' ? 'match' : req.status === 'pending' ? 'neutral' : 'danger'
  const label = { pending: 'Waiting', accepted: 'Accepted', declined: 'Declined', withdrawn: 'Withdrawn' }[req.status]
  return (
    <article aria-label={`Request to ${owner?.name ?? 'a trip'}`} className="rounded-[var(--radius-card)] border border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[17px] font-bold">{req.rideId ? `Join ${firstName(owner?.name ?? 'a')}'s ride` : (owner?.name ?? 'A trip')}</p>
          {target && (
            <p className="text-[15px] text-muted">
              {PLACES_BY_ID[target.fromPlaceId]?.shortName} to {PLACES_BY_ID[target.toPlaceId]?.shortName}
            </p>
          )}
          <p className="tabular text-[15px] text-muted">
            Proposed {formatTime(req.proposedTime)}, {formatDate(req.proposedTime)}
          </p>
        </div>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {req.reason && req.status !== 'accepted' && <p className="mt-2 text-[13px] text-muted">{req.reason}</p>}
      {req.status === 'accepted' && owner && (
        <div className="mt-3">
          <WhatsAppLink user={owner} />
        </div>
      )}
    </article>
  )
}



function TripCard({ trip }: { trip: Trip }) {
  const user = useUser()
  const { db, now, apply, notify } = useApp()
  const navigate = useNavigate()
  const ride = rideOfTrip(trip.id, db.rides)
  const [confirming, setConfirming] = useState(false)
  const isHost = ride?.hostTripId === trip.id
  const status = ride ? (ride.totalPeople >= capacityOf(ride.vehicle) ? 'Ride full' : 'In a ride') : 'Open'
  return (
    <article aria-label={`Trip to ${PLACES_BY_ID[trip.toPlaceId]?.shortName}`} className="rounded-[var(--radius-card)] border border-line p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-[17px] font-bold">
            {PLACES_BY_ID[trip.fromPlaceId]?.shortName} <ArrowRight size={16} aria-hidden /> {PLACES_BY_ID[trip.toPlaceId]?.shortName}
          </p>
          <p className="tabular text-[15px] text-muted">{formatSpan(trip.windowStart, trip.windowEnd)}</p>
          <p className="text-[15px] text-muted">
            {peopleText(trip.groupSize)}
            {trip.purpose && trip.purpose !== 'other' ? ` · ${trip.purpose}` : ''}
            {trip.trainOrFlightNo ? ` ${trip.trainOrFlightNo}` : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge tone={ride ? 'match' : 'neutral'}>{status}</Badge>
          {leavingSoon(trip, now) && <Badge tone="neutral">Leaving soon</Badge>}
        </div>
      </div>

      {ride && <RidePanel ride={ride} myTrip={trip} />}

      <div className="mt-3 flex flex-col gap-2">
        {!ride && (
          <Button size="sm" variant="secondary" onClick={() => navigate(`/matches?trip=${trip.id}`)}>
            See matches
          </Button>
        )}
        {confirming ? (
          <div className="rounded-xl bg-danger-soft p-3">
            <p className="mb-2 text-[15px] font-medium text-danger">
              {ride && isHost
                ? 'You are the host: cancelling ends the ride for everyone.'
                : ride
                  ? 'You will leave the ride and free your seats.'
                  : 'Cancel this trip?'}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  const r = apply((s, at) => cancelTrip(s, trip.id, user.id, at))
                  notify(r.ok ? 'Trip cancelled.' : r.error)
                }}
              >
                Yes, cancel trip
              </Button>
              <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                Keep it
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}>
            Cancel trip
          </Button>
        )}
      </div>
    </article>
  )
}

function RidePanel({ ride, myTrip }: { ride: Ride; myTrip: Trip }) {
  const user = useUser()
  const { db } = useApp()
  const userOf = (id: string | undefined) => db.users.find((u) => u.id === id)
  const members = rideMembers(ride, db.trips)
  const seats = seatsLeft(ride)
  return (
    <div className="mt-3 rounded-[var(--radius-card)] bg-subtle p-3" aria-label="Your ride">
      <p className="text-[15px] font-bold">
        Your ride · {vehicleName(ride.vehicle)} · {ride.totalPeople} of {capacityOf(ride.vehicle)} seats taken
      </p>
      <p className="tabular text-[15px]">
        Meets {formatTime(ride.meetingTime)}, {formatDate(ride.meetingTime)} · <strong>{seatsText(seats)}</strong>
      </p>
      <ul className="mt-2 flex flex-col gap-2">
        {members.map((m) => {
          const u = userOf(m.userId)
          if (!u) return null
          const me = m.userId === user.id
          return (
            <li key={m.id} className="flex flex-col gap-1 rounded-xl bg-surface p-2">
              <div className="flex items-center gap-2">
                <Avatar name={u.name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {me ? 'You' : u.name}
                    {ride.hostTripId === m.id && <span className="ml-2 text-[13px] font-medium text-muted">Host</span>}
                  </p>
                  <p className="text-[13px] text-muted">
                    {u.hall} · {peopleText(m.groupSize)} · to {PLACES_BY_ID[m.toPlaceId]?.shortName}
                  </p>
                </div>
              </div>
              {!me && <WhatsAppLink user={u} />}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 flex items-start gap-2 text-[13px] text-muted">
        <Route size={16} className="mt-0.5 shrink-0" aria-hidden />
        {routeText(dropOrderOf(members), myTrip.toPlaceId, PLACES_BY_ID)}
      </p>
    </div>
  )
}
