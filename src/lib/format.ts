import { addDays, format, isSameDay } from 'date-fns'
import type { Place, VehicleType } from '../data/types'
import { VEHICLES } from '../config/vehicles'
import type { Direction, TimeFields } from './time'
import { widenedSpan } from './time'

/**
 * Human-readable copy (CLAUDE.md §6). Times are shown in the device's local time zone;
 * the prototype assumes users are in IST.
 */

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "40 min", "1 h 20 min", "3 h", "1 day", "1 day 2 h". Days drop the minutes. */
export function formatDuration(totalMin: number): string {
  const min = Math.round(Math.abs(totalMin))
  if (min < 60) return `${min} min`
  if (min < 1440) {
    const h = Math.floor(min / 60)
    const m = min % 60
    return m === 0 ? `${h} h` : `${h} h ${m} min`
  }
  const d = Math.floor(min / 1440)
  const h = Math.floor((min % 1440) / 60)
  return h === 0 ? plural(d, 'day') : `${plural(d, 'day')} ${h} h`
}

interface Compromise {
  myAdjustmentMin: number
  theirAdjustmentMin: number
  adjustmentDirection: { me: Direction; them: Direction }
}

function side(who: 'You' | 'They', min: number, dir: Direction): string | null {
  if (min === 0 || dir === 'none') return null
  return `${who}'d leave ${formatDuration(min)} ${dir}`
}

/** "You'd leave 40 min earlier", "They'd leave 1 day earlier", both joined with " · ", or no change. */
export function compromiseText(m: Compromise): string {
  const parts = [
    side('You', m.myAdjustmentMin, m.adjustmentDirection.me),
    side('They', m.theirAdjustmentMin, m.adjustmentDirection.them),
  ].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'No change for either of you'
}

export function vehicleName(v: VehicleType): string {
  return VEHICLES[v].label
}

/** "Fits in a cab" for regular vehicles, "Needs a big auto" for the bigger ones. */
export function vehicleText(v: VehicleType): string {
  const { article, label } = VEHICLES[v]
  return v === 'auto' || v === 'cab' ? `Fits in ${article} ${label}` : `Needs ${article} ${label}`
}

export function seatsText(seatsLeft: number): string {
  return seatsLeft <= 0 ? 'Full' : `${plural(seatsLeft, 'seat')} left`
}

export function peopleText(n: number): string {
  return n === 1 ? '1 person' : `${n} people`
}

/**
 * "Same destination", "Drops you at Z Square first, then goes on to Central",
 * "Drops at Z Square first, then goes on to Central" (when your stop is the later one),
 * or "Drops at Rawatpur, then Moti Jheel, then Anwarganj" for 3+ stops.
 */
export function routeText(dropOrder: string[], myToPlaceId: string, places: Record<string, Place>): string {
  if (dropOrder.length <= 1) return 'Same destination'
  const name = (id: string) => places[id]?.shortName ?? id
  if (dropOrder.length === 2) {
    const [first, second] = dropOrder as [string, string]
    const who = first === myToPlaceId ? 'Drops you at' : 'Drops at'
    return `${who} ${name(first)} first, then goes on to ${name(second)}`
  }
  return `Drops at ${dropOrder.map(name).join(', then ')}`
}

export const formatTime = (iso: string) => format(new Date(iso), 'h:mm a')

/** Meeting time for cards: "9:40 PM" today, "Tomorrow, 9:40 AM", otherwise "Sat 12 Dec, 5:30 PM". */
export function formatMeeting(iso: string, now: Date): string {
  const d = new Date(iso)
  if (isSameDay(d, now)) return formatTime(iso)
  if (isSameDay(d, addDays(now, 1))) return `Tomorrow, ${formatTime(iso)}`
  return `${format(d, 'EEE d MMM')}, ${formatTime(iso)}`
}
export const formatDate = (iso: string) => format(new Date(iso), 'd MMM')

/** "4:30 PM – 6:00 PM, 12 Dec" or "11:00 PM, 12 Dec – 1:00 AM, 13 Dec". */
export function formatSpan(startIso: string, endIso: string): string {
  const s = new Date(startIso)
  const e = new Date(endIso)
  if (isSameDay(s, e)) return `${formatTime(startIso)} – ${formatTime(endIso)}, ${formatDate(startIso)}`
  return `${formatTime(startIso)}, ${formatDate(startIso)} – ${formatTime(endIso)}, ${formatDate(endIso)}`
}

/** Live summary on the Post form: "You'll see people leaving between 4:30 PM and 6:00 PM, 12 Dec". */
export function reachSummary(t: TimeFields): string {
  const w = widenedSpan(t)
  const s = new Date(w.start * 60_000).toISOString()
  const e = new Date(w.end * 60_000).toISOString()
  const between = formatSpan(s, e).replace(' – ', ' and ')
  return `You'll see people leaving between ${between}`
}
