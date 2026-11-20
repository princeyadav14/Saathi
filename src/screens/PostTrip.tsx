import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowUpDown, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import Button from '../components/ui/Button'
import Chip from '../components/ui/Chip'
import Field, { inputClass } from '../components/ui/Field'
import Stepper from '../components/ui/Stepper'
import FlexPicker from '../components/FlexPicker'
import PlacePicker from '../components/PlacePicker'
import { useApp, useUser } from '../state/AppState'
import { CAMPUS_PLACE_ID, PLACES_BY_ID } from '../config/places'
import { ALL_VEHICLES, VEHICLES } from '../config/vehicles'
import { MAX_GROUP, MIN_GROUP } from '../config/rules'
import type { Purpose, VehicleType } from '../data/types'
import type { TripSpec } from '../lib/matching'
import { buildWindow, isExpired } from '../lib/time'
import { reachSummary } from '../lib/format'
import { defaultFlexLater, validateTrip } from '../lib/validation'
import { postTrip } from '../lib/rides'
import { addDays, ymd } from '../lib/dateInput'

const PURPOSES: { value: Purpose; label: string }[] = [
  { value: 'train', label: 'Train' },
  { value: 'flight', label: 'Flight' },
  { value: 'outing', label: 'Outing' },
  { value: 'other', label: 'Other' },
]

/** A sensible starting window: 5–6 PM, or the next hour or so if the date is today. */
function defaultWindow(dateYmd: string, now: Date): [string, string] {
  if (dateYmd !== ymd(now)) return ['17:00', '18:00']
  const base = new Date(now.getTime() + 30 * 60_000)
  base.setMinutes(base.getMinutes() < 30 ? 30 : 60, 0, 0)
  return [format(base, 'HH:mm'), format(new Date(base.getTime() + 60 * 60_000), 'HH:mm')]
}

/** Post a trip. Arrives pre-filled from a search (from, to, date, group), so only the rest needs setting. */
export default function PostTrip() {
  const user = useUser()
  const { now, apply } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const initialDate = params.get('date') ?? ymd(addDays(now, 1))
  const [initialStart, initialEnd] = defaultWindow(initialDate, now)
  const groupParam = Number(params.get('group'))

  const [fromId, setFromId] = useState(params.get('from') ?? CAMPUS_PLACE_ID)
  const [toId, setToId] = useState(params.get('to') ?? '')
  const [date, setDate] = useState(initialDate)
  const [start, setStart] = useState(initialStart)
  const [end, setEnd] = useState(initialEnd)
  const [flexEarlier, setFlexEarlier] = useState(30)
  const [flexLater, setFlexLater] = useState(defaultFlexLater())
  const [laterTouched, setLaterTouched] = useState(false)
  const [group, setGroup] = useState(groupParam >= MIN_GROUP && groupParam <= MAX_GROUP ? groupParam : 1)
  const [vehicles, setVehicles] = useState<VehicleType[]>([...ALL_VEHICLES])
  const [purpose, setPurpose] = useState<Purpose | undefined>()
  const [refNo, setRefNo] = useState('')
  const [sameGender, setSameGender] = useState(false)
  const [picker, setPicker] = useState<'from' | 'to' | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string>()

  const window_ = useMemo(() => buildWindow(date, start, end), [date, start, end])
  const spec: TripSpec = {
    userId: user.id,
    fromPlaceId: fromId,
    toPlaceId: toId,
    windowStart: window_.windowStart,
    windowEnd: window_.windowEnd,
    flexEarlierMin: flexEarlier,
    flexLaterMin: flexLater,
    groupSize: group,
    vehiclePrefs: vehicles,
    ...(purpose ? { purpose } : {}),
    ...((purpose === 'train' || purpose === 'flight') && refNo.trim() ? { trainOrFlightNo: refNo.trim() } : {}),
    sameGenderOnly: sameGender,
  }

  const errors = validateTrip(spec, user)
  const toError = toId ? undefined : "Choose where you're going"
  const pastError = !errors.window && toId && isExpired(spec, now) ? 'That time has already passed' : undefined
  const show = submitted

  const choosePurpose = (p: Purpose) => {
    const next = purpose === p ? undefined : p
    setPurpose(next)
    if (!laterTouched) setFlexLater(defaultFlexLater(next))
  }
  const toggleVehicle = (v: VehicleType) =>
    setVehicles((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]))
  const swap = () => {
    if (!toId) return
    setFromId(toId)
    setToId(fromId)
  }

  const submit = () => {
    setSubmitted(true)
    setServerError(undefined)
    if (toError || pastError || Object.keys(errors).length > 0) return
    const result = apply((s, at) => postTrip(s, spec, user.id, at))
    if (!result.ok) return setServerError(result.error)
    const q = new URLSearchParams({ trip: result.trip.id, posted: '1' })
    const request = params.get('request')
    if (request) q.set('request', request)
    navigate(`/matches?${q.toString()}`)
  }

  const today = ymd(now)

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-6">
        <header>
          <h1 className="text-[28px] font-extrabold">Post a trip</h1>
          <p className="text-muted">
            {params.get('to') ? 'Pre-filled from your search. Set how flexible you are, then post.' : 'Tell people when and where you are going.'}
          </p>
        </header>

        <section aria-label="Route" className="flex items-stretch gap-2">
          <div className="flex flex-1 flex-col gap-2">
            <PlaceButton label="Pickup" placeId={fromId} onClick={() => setPicker('from')} />
            <PlaceButton label="Destination" placeId={toId} error={show ? toError : undefined} onClick={() => setPicker('to')} />
          </div>
          <button
            type="button"
            aria-label="Swap pickup and destination"
            disabled={!toId}
            onClick={swap}
            className="flex w-11 shrink-0 items-center justify-center self-center rounded-xl border border-line py-6 hover:border-ink disabled:opacity-40"
          >
            <ArrowUpDown size={18} aria-hidden />
          </button>
        </section>
        {show && errors.places && (
          <p role="alert" className="-mt-4 text-[13px] font-medium text-danger">
            {errors.places}
          </p>
        )}

        <Field label="Date" htmlFor="trip-date">
          <input id="trip-date" type="date" className={`${inputClass} tabular`} min={today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </Field>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[15px] font-semibold">Leave between</legend>
          <div className="flex items-center gap-3">
            <input aria-label="Earliest time" type="time" step={300} className={`${inputClass} tabular`} value={start} onChange={(e) => setStart(e.target.value)} />
            <span className="text-muted" aria-hidden>
              to
            </span>
            <input aria-label="Latest time" type="time" step={300} className={`${inputClass} tabular`} value={end} onChange={(e) => setEnd(e.target.value)} />
          </div>
          {window_.crossesMidnight && <p className="text-[13px] text-muted">Ends the next day.</p>}
          {show && (errors.window || pastError) && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {errors.window ?? pastError}
            </p>
          )}
        </fieldset>

        <FlexPicker label="Can leave earlier by" value={flexEarlier} onChange={setFlexEarlier} error={show ? errors.flexEarlierMin : undefined} />
        <FlexPicker
          label="Can leave later by"
          value={flexLater}
          onChange={(m) => {
            setLaterTouched(true)
            setFlexLater(m)
          }}
          error={show ? errors.flexLaterMin : undefined}
        />

        <div role="status" aria-label="Summary" className="rounded-[var(--radius-card)] bg-subtle p-3 text-[15px] font-medium">
          {!errors.window ? reachSummary(spec) : 'Pick a valid time span to see who you will reach.'}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold">How many of you?</span>
          <Stepper label="How many of you" value={group} min={MIN_GROUP} max={MAX_GROUP} onChange={setGroup} />
        </div>

        <div role="group" aria-label="Vehicles you are okay with" className="flex flex-col gap-2">
          <span className="text-[15px] font-semibold">Vehicles you're okay with</span>
          <div className="flex flex-wrap gap-2">
            {ALL_VEHICLES.map((v) => (
              <Chip key={v} selected={vehicles.includes(v)} onClick={() => toggleVehicle(v)}>
                {VEHICLES[v].label} · up to {VEHICLES[v].capacity}
              </Chip>
            ))}
          </div>
          {(errors.vehiclePrefs || errors.groupSize) && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {errors.vehiclePrefs ?? errors.groupSize}
            </p>
          )}
        </div>

        <div role="group" aria-label="Purpose" className="flex flex-col gap-2">
          <span className="text-[15px] font-semibold">Purpose (optional)</span>
          <div className="flex flex-wrap gap-2">
            {PURPOSES.map((p) => (
              <Chip key={p.value} selected={purpose === p.value} onClick={() => choosePurpose(p.value)}>
                {p.label}
              </Chip>
            ))}
          </div>
          {(purpose === 'train' || purpose === 'flight') && (
            <p className="text-[13px] text-muted">Leaving late could mean missing it, so "later" is set to none. Change it if you like.</p>
          )}
        </div>
        {(purpose === 'train' || purpose === 'flight') && (
          <Field label={purpose === 'train' ? 'Train number (optional)' : 'Flight number (optional)'} htmlFor="ref-no" hint="Helps others heading to the same train or flight.">
            <input id="ref-no" className={inputClass} value={refNo} onChange={(e) => setRefNo(e.target.value)} />
          </Field>
        )}

        <div className="flex items-start justify-between gap-4">
          <div>
            <label htmlFor="same-gender" className="text-[15px] font-semibold">
              Same gender only
            </label>
            <p className="text-[13px] text-muted">
              {user.gender ? 'Only match with people of the same gender.' : 'Add your gender when you sign up to use this.'}
            </p>
            {show && errors.sameGenderOnly && (
              <p role="alert" className="text-[13px] font-medium text-danger">
                {errors.sameGenderOnly}
              </p>
            )}
          </div>
          <button
            id="same-gender"
            type="button"
            role="switch"
            aria-checked={sameGender}
            disabled={!user.gender}
            onClick={() => setSameGender(!sameGender)}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-150 disabled:opacity-40 ${sameGender ? 'bg-ink' : 'bg-line'}`}
          >
            <span className={`absolute top-1 left-1 h-6 w-6 rounded-full bg-white transition-transform duration-150 ${sameGender ? 'translate-x-6' : ''}`} />
          </button>
        </div>
      </div>

      <div className="sticky bottom-14 border-t border-line bg-surface p-4">
        {serverError && (
          <p role="alert" className="mb-2 text-[13px] font-medium text-danger">
            {serverError}
          </p>
        )}
        <Button onClick={submit}>Post trip</Button>
      </div>

      {picker && (
        <PlacePicker
          title={picker === 'from' ? 'Pickup' : 'Destination'}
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

function PlaceButton({ label, placeId, error, onClick }: { label: string; placeId: string; error?: string; onClick: () => void }) {
  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        aria-label={`${label}: ${placeId ? PLACES_BY_ID[placeId]?.name : 'not chosen'}`}
        onClick={onClick}
        className="flex min-h-14 items-center gap-3 rounded-xl border border-line px-3 text-left hover:border-ink"
      >
        <span className="flex-1">
          <span className="block text-[13px] text-muted">{label}</span>
          <span className={`block font-semibold ${placeId ? '' : 'text-muted'}`}>{placeId ? PLACES_BY_ID[placeId]?.name : 'Choose a place'}</span>
        </span>
        <ChevronRight size={18} className="text-muted" aria-hidden />
      </button>
      {error && (
        <p role="alert" className="text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
