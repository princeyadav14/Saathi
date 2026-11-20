import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpDown, ChevronRight, MapPin, SearchX, TrendingUp } from 'lucide-react'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Stepper from '../components/ui/Stepper'
import { EmptyState } from '../components/ui/States'
import MatchList from '../components/MatchList'
import PlacePicker from '../components/PlacePicker'
import { useApp, useUser } from '../state/AppState'
import { CAMPUS_PLACE_ID, PLACES_BY_ID } from '../config/places'
import { MAX_GROUP, MIN_GROUP } from '../config/rules'
import { matchContext } from '../data/repository'
import { findMatches, searchSpec, targetKey } from '../lib/matching'
import { isExpired, toMin } from '../lib/time'
import { addDays, ymd } from '../lib/dateInput'
import { format } from 'date-fns'

/** Find: search by destination + date without posting. Requesting a ride goes through Post a trip. */
export default function Home() {
  const user = useUser()
  const { db, now } = useApp()
  const navigate = useNavigate()
  const [fromId, setFromId] = useState(CAMPUS_PLACE_ID)
  const [toId, setToId] = useState<string>('')
  const [date, setDate] = useState(() => ymd(new Date()))
  const [group, setGroup] = useState(1)
  const [picker, setPicker] = useState<'from' | 'to' | null>(null)

  const today = ymd(now)
  const tomorrow = ymd(addDays(now, 1))
  const dateLabel = format(new Date(`${date}T00:00`), 'd MMM')

  const matches = useMemo(() => {
    if (!toId) return []
    const spec = searchSpec({ userId: user.id, fromPlaceId: fromId, toPlaceId: toId, dateYmd: date, groupSize: group })
    return findMatches(spec, matchContext(db, now))
  }, [db, now, user.id, fromId, toId, date, group])

  // "14 trips to Kanpur Central this week"
  const weekEnd = now.getTime() + 7 * 86_400_000
  const live = db.trips.filter(
    (t) => t.status !== 'cancelled' && !isExpired(t, now) && toMin(t.windowStart) * 60_000 <= weekEnd,
  )
  const demand = toId ? live.filter((t) => t.toPlaceId === toId) : live
  const demandLine = toId
    ? demand.length === 0
      ? `No trips to ${PLACES_BY_ID[toId]?.name} posted this week yet`
      : `${demand.length} trip${demand.length === 1 ? '' : 's'} to ${PLACES_BY_ID[toId]?.name} this week`
    : `${live.length} trips posted this week`

  const popular = useMemo(() => {
    const counts = new Map<string, number>()
    for (const t of live) counts.set(t.toPlaceId, (counts.get(t.toPlaceId) ?? 0) + 1)
    return [...counts.entries()]
      .filter(([id]) => id !== fromId)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([id]) => id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, now, fromId])

  const swap = () => {
    if (!toId) return
    setFromId(toId)
    setToId(fromId)
  }

  const toPost = (requestKey?: string) => {
    const q = new URLSearchParams({ from: fromId, to: toId, date, group: String(group) })
    if (requestKey) q.set('request', requestKey)
    navigate(`/post?${q.toString()}`)
  }

  const isPicked = date !== today && date !== tomorrow

  return (
    <div className="flex flex-1 flex-col gap-5 px-4 pt-5 pb-8">
      <header>
        <h1 className="text-[28px] font-extrabold">Where to?</h1>
        <p className="text-muted">Hi {user.name.split(' ')[0]}. See who's going your way, no posting needed.</p>
      </header>

      <div className="flex items-stretch gap-2">
        <div className="flex flex-1 flex-col gap-2">
          <button
            type="button"
            aria-label={`From: ${PLACES_BY_ID[fromId]?.name}`}
            onClick={() => setPicker('from')}
            className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 text-left hover:border-ink"
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-ink" aria-hidden />
            <span className="flex-1 truncate text-[15px]">
              <span className="text-muted">From </span>
              <span className="font-semibold">{PLACES_BY_ID[fromId]?.name}</span>
            </span>
          </button>
          <button
            type="button"
            aria-label={`Where to? ${toId ? PLACES_BY_ID[toId]?.name : 'Choose a destination'}`}
            onClick={() => setPicker('to')}
            className="flex min-h-14 items-center gap-3 rounded-xl bg-subtle px-3 text-left hover:bg-line"
          >
            <MapPin size={20} aria-hidden />
            <span className={`flex-1 truncate text-lg font-semibold ${toId ? '' : 'text-muted'}`}>
              {toId ? PLACES_BY_ID[toId]?.name : 'Where to?'}
            </span>
            <ChevronRight size={18} className="text-muted" aria-hidden />
          </button>
        </div>
        <button
          type="button"
          aria-label="Swap pickup and destination"
          disabled={!toId}
          onClick={swap}
          className="flex w-11 shrink-0 items-center justify-center rounded-xl border border-line hover:border-ink disabled:opacity-40"
        >
          <ArrowUpDown size={18} aria-hidden />
        </button>
      </div>

      <div role="group" aria-label="Date" className="flex flex-wrap gap-2">
        <Chip selected={date === today} onClick={() => setDate(today)}>
          Today
        </Chip>
        <Chip selected={date === tomorrow} onClick={() => setDate(tomorrow)}>
          Tomorrow
        </Chip>
        <label
          className={`relative inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[15px] font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${
            isPicked ? 'border-ink bg-ink text-white' : 'border-line bg-surface hover:border-ink'
          }`}
        >
          {isPicked ? dateLabel : 'Pick date'}
          <input
            type="date"
            aria-label="Pick date"
            min={today}
            value={date}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onClick={(e) => {
              try {
                e.currentTarget.showPicker?.()
              } catch {
                /* some browsers only open the picker from the icon */
              }
            }}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
        </label>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[15px] font-semibold" id="group-label">
          How many of you?
        </span>
        <Stepper label="How many of you" value={group} min={MIN_GROUP} max={MAX_GROUP} onChange={setGroup} />
      </div>

      <p className="flex items-center gap-2 text-[15px] text-muted">
        <TrendingUp size={16} aria-hidden /> {demandLine}
      </p>

      {!toId ? (
        popular.length > 0 && (
          <section aria-label="Popular destinations" className="flex flex-col gap-2">
            <h2 className="text-lg font-bold">Popular this week</h2>
            <div className="flex flex-wrap gap-2">
              {popular.map((id) => (
                <Chip key={id} onClick={() => setToId(id)}>
                  {PLACES_BY_ID[id]?.shortName}
                </Chip>
              ))}
            </div>
          </section>
        )
      ) : (
        <>
          <h2 className="sr-only">Results</h2>
          {matches.length === 0 ? (
            <EmptyState
              Icon={SearchX}
              title={`No one going to ${PLACES_BY_ID[toId]?.shortName} on ${dateLabel} yet`}
              body="Post your trip and people going your way will find you."
            />
          ) : (
            <>
              <p className="text-[13px] text-muted">
                Showing everyone who can leave on {dateLabel}, including people who can shift from another day.
              </p>
              <MatchList matches={matches} myToPlaceId={toId} onRequest={(m) => toPost(targetKey(m))} />
            </>
          )}
          <section className="rounded-[var(--radius-card)] border border-line p-4">
            <h2 className="text-lg font-bold">Post your trip</h2>
            <p className="mb-3 text-[15px] text-muted">Post your trip so people going your way can find you.</p>
            <Button onClick={() => toPost()}>Post your trip</Button>
          </section>
        </>
      )}

      {picker && (
        <PlacePicker
          title={picker === 'from' ? 'Pickup' : 'Where to?'}
          exclude={picker === 'from' ? toId : fromId}
          onClose={() => setPicker(null)}
          onPick={(id) => {
            if (picker === 'from') setFromId(id)
            else setToId(id)
            setPicker(null)
          }}
        />
      )}
    </div>
  )
}
