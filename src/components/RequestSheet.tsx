import { useState } from 'react'
import Avatar from './ui/Avatar'
import Badge from './ui/Badge'
import Button from './ui/Button'
import Field, { inputClass } from './ui/Field'
import Sheet from './ui/Sheet'
import { useApp } from '../state/AppState'
import { PLACES_BY_ID } from '../config/places'
import type { Trip } from '../data/types'
import type { Match } from '../lib/matching'
import { adjustmentAt, directionAt, earliestMeetingMin, fromMin, intersect, widenedSpan } from '../lib/time'
import { TIME_STEP_MIN } from '../config/rules'
import { compromiseText, formatDate, formatSpan, formatTime, peopleText, routeText } from '../lib/format'
import { inputToMin, minToInput } from '../lib/dateInput'
import { sendRequest } from '../lib/rides'

/**
 * Request to share (or join a ride). The proposed time starts at the best meeting time and can be
 * changed anywhere both people can manage. The compromise for both sides updates as you edit.
 */
export default function RequestSheet({
  me,
  match,
  onClose,
  onSent,
}: {
  me: Trip
  match: Match
  onClose: () => void
  onSent: () => void
}) {
  const { db, user, now, apply } = useApp()
  const [value, setValue] = useState(() => minToInput(Date.parse(match.meetingTime) / 60_000))
  const [error, setError] = useState<string>()

  const target = match.target
  const other = target.type === 'trip' ? target.trip : null
  const lead = target.type === 'trip' ? target.trip : target.trips[0]!
  const names = (target.type === 'trip' ? [target.trip] : target.trips).map(
    (t) => db.users.find((u) => u.id === t.userId)?.name ?? 'Someone',
  )
  const owner = db.users.find((u) => u.id === lead.userId)
  const isRide = target.type === 'ride'

  // Allowed range: inside both widened spans, at least 15 minutes from now, on a 5-minute mark.
  const nowMin = earliestMeetingMin(now)
  const both = other ? intersect(widenedSpan(me), widenedSpan(other)) : null
  const lo = both ? Math.max(both.start, nowMin) : nowMin
  const hi = both ? both.end : nowMin
  const t = inputToMin(value)
  const aligned = !Number.isNaN(t) && t % TIME_STEP_MIN === 0
  const valid = isRide || (aligned && t >= lo && t <= hi)

  const preview = compromiseText({
    myAdjustmentMin: isRide ? match.myAdjustmentMin : adjustmentAt(me, t),
    theirAdjustmentMin: other ? adjustmentAt(other, t) : 0,
    adjustmentDirection: {
      me: isRide ? match.adjustmentDirection.me : directionAt(me, t),
      them: other ? directionAt(other, t) : 'none',
    },
  })
  const suggested = minToInput(Date.parse(match.meetingTime) / 60_000)

  const send = () => {
    if (!user) return
    const result = apply((s, at) =>
      sendRequest(
        s,
        {
          actorUserId: user.id,
          fromTripId: me.id,
          ...(target.type === 'ride' ? { rideId: target.ride.id } : { toTripId: target.trip.id }),
          ...(isRide ? {} : { proposedTime: fromMin(t) }),
        },
        at,
      ),
    )
    if (!result.ok) return setError(result.error)
    onSent()
  }

  return (
    <Sheet
      title={isRide ? 'Join ride' : 'Request to share'}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          {error && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {error}
            </p>
          )}
          <Button disabled={!valid} onClick={send}>
            Send request
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-3">
        <Avatar name={names[0] ?? '?'} />
        <div className="min-w-0">
          <p className="truncate text-[17px] font-bold">{isRide ? `Ride with ${names.map((n) => n.split(' ')[0]).join(' + ')}` : names[0]}</p>
          <p className="text-[15px] text-muted">
            {owner?.hall} · {peopleText(lead.groupSize)}
          </p>
        </div>
      </div>
      <p className="mt-3 text-[15px] font-semibold">
        {PLACES_BY_ID[lead.fromPlaceId]?.shortName} to {PLACES_BY_ID[lead.toPlaceId]?.shortName}
        <span className="font-normal text-muted"> · {routeText(match.dropOrder, me.toPlaceId, PLACES_BY_ID)}</span>
      </p>

      <div className="mt-4 rounded-[var(--radius-card)] bg-subtle p-3">
        <p className="mb-1 text-[13px] font-semibold text-muted">What each of you gives up</p>
        <p className="text-[15px] font-semibold" data-testid="compromise-preview">
          {preview}
        </p>
      </div>

      <div className="mt-4">
        {isRide ? (
          <>
            <p className="text-[15px] font-semibold">Ride time</p>
            <p className="tabular text-[15px]">
              {formatTime(match.meetingTime)}, {formatDate(match.meetingTime)}
            </p>
            <p className="mt-1 text-[13px] text-muted">A ride keeps the time it was formed with, so it can't be changed here.</p>
          </>
        ) : (
          <Field
            label="Proposed time"
            htmlFor="proposed-time"
            error={
              valid
                ? undefined
                : aligned || Number.isNaN(t)
                  ? `Pick a time you can both do, between ${formatSpan(fromMin(lo), fromMin(hi))}`
                  : 'Meeting times use 5-minute steps'
            }
            hint={`You can both do ${formatSpan(fromMin(lo), fromMin(hi))} (at least 15 minutes from now)`}
          >
            <input
              id="proposed-time"
              type="datetime-local"
              step={TIME_STEP_MIN * 60}
              className={`${inputClass} tabular`}
              value={value}
              min={minToInput(lo)}
              max={minToInput(hi)}
              onChange={(e) => {
                setValue(e.target.value)
                setError(undefined)
              }}
            />
            {value !== suggested && (
              <button
                type="button"
                className="min-h-11 self-start text-[15px] font-semibold underline underline-offset-4"
                onClick={() => setValue(suggested)}
              >
                Use the suggested time ({formatTime(match.meetingTime)})
              </button>
            )}
          </Field>
        )}
      </div>

      <p className="mt-4 flex items-center gap-2 text-[13px] text-muted">
        <Badge tone="neutral">Private</Badge> Their WhatsApp number is shown only if they accept.
      </p>
    </Sheet>
  )
}
