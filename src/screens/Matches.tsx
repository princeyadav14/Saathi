import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleCheck, SearchX, Ticket } from 'lucide-react'
import Button from '../components/ui/Button'
import { EmptyState } from '../components/ui/States'
import MatchList from '../components/MatchList'
import RequestSheet from '../components/RequestSheet'
import { useApp, useUser } from '../state/AppState'
import { PLACES_BY_ID } from '../config/places'
import { matchContext } from '../data/repository'
import { findMatches, rideOfTrip, targetKey, type Match } from '../lib/matching'
import { formatSpan } from '../lib/format'
import { isExpired } from '../lib/time'

/** Matches for one of my posted trips. After posting from a search, the request sheet opens for the match I picked. */
export default function Matches() {
  const user = useUser()
  const { db, now, notify } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [selected, setSelected] = useState<Match | null>(null)

  const mine = db.trips.filter((t) => t.userId === user.id && t.status !== 'cancelled' && !isExpired(t, now))
  const tripId = params.get('trip')
  const trip = tripId ? db.trips.find((t) => t.id === tripId && t.userId === user.id) : mine[mine.length - 1]
  const inRide = trip ? rideOfTrip(trip.id, db.rides) : undefined

  const matches = useMemo(() => (trip ? findMatches(trip, matchContext(db, now)) : []), [db, now, trip])
  const requestedKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const r of db.requests) {
      if (r.status !== 'pending' || r.fromTripId !== trip?.id) continue
      keys.add(r.rideId ? `ride:${r.rideId}` : `trip:${r.toTripId}`)
    }
    return keys
  }, [db.requests, trip?.id])

  // Open the request sheet for the match picked on the Find screen, once.
  const autoOpened = useRef(false)
  const wanted = params.get('request')
  useEffect(() => {
    if (autoOpened.current || !wanted) return
    const m = matches.find((x) => targetKey(x) === wanted)
    if (m) {
      autoOpened.current = true
      setSelected(m)
    }
  }, [wanted, matches])

  if (!trip) {
    return (
      <div className="flex flex-1 flex-col px-4 pt-5">
        <h1 className="text-[28px] font-extrabold">Matches</h1>
        <EmptyState
          Icon={SearchX}
          title="No trip to match yet"
          body="Post a trip and the people going your way show up here."
          action={<Button onClick={() => navigate('/post')}>Post a trip</Button>}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-3 pb-8">
      <Link to="/trips" className="inline-flex min-h-11 items-center gap-1 self-start font-medium">
        <ArrowLeft size={18} aria-hidden /> My trips
      </Link>

      <header>
        <h1 className="text-[28px] font-extrabold">Matches</h1>
        <p className="flex items-center gap-2 font-semibold">
          {PLACES_BY_ID[trip.fromPlaceId]?.shortName} <ArrowRight size={16} aria-hidden /> {PLACES_BY_ID[trip.toPlaceId]?.shortName}
        </p>
        <p className="tabular text-muted">{formatSpan(trip.windowStart, trip.windowEnd)}</p>
      </header>

      {params.get('posted') && (
        <p role="status" className="flex items-start gap-2 rounded-[var(--radius-card)] bg-match-soft p-3 font-medium text-match-ink">
          <CircleCheck size={20} className="mt-0.5 shrink-0" aria-hidden />
          Your trip is posted. People going your way can now find and request you.
        </p>
      )}

      {inRide ? (
        <EmptyState
          Icon={Ticket}
          title="You're already in a ride"
          body="Others can ask to join it. Open My trips to see who's in and the seats left."
          action={
            <Button onClick={() => navigate('/trips')}>
              View my ride
            </Button>
          }
        />
      ) : matches.length === 0 ? (
        <EmptyState
          Icon={SearchX}
          title="No matches yet"
          body="Your trip is open, so anyone going your way can request you. Check My trips for requests."
          action={
            <Button variant="secondary" onClick={() => navigate('/trips')}>
              Go to My trips
            </Button>
          }
        />
      ) : (
        <MatchList matches={matches} myToPlaceId={trip.toPlaceId} requestedKeys={requestedKeys} onRequest={setSelected} />
      )}

      {selected && (
        <RequestSheet
          me={trip}
          match={selected}
          onClose={() => setSelected(null)}
          onSent={() => {
            setSelected(null)
            notify('Request sent. You will see their answer in My trips.')
          }}
        />
      )}
    </div>
  )
}
