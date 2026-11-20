import type { Trip } from '../data/types'
import { LEAVING_SOON_MIN, MIN_LEAD_MIN, TIME_STEP_MIN } from '../config/rules'

/** The time fields of a trip. Everything here works in epoch minutes. */
export type TimeFields = Pick<Trip, 'windowStart' | 'windowEnd' | 'flexEarlierMin' | 'flexLaterMin'>

export interface Span {
  start: number
  end: number
}

export type Direction = 'earlier' | 'later' | 'none'

export const toMin = (iso: string): number => Date.parse(iso) / 60_000
export const fromMin = (min: number): string => new Date(min * 60_000).toISOString()

export function preferredSpan(t: TimeFields): Span {
  return { start: toMin(t.windowStart), end: toMin(t.windowEnd) }
}

/** [windowStart − flexEarlier, windowEnd + flexLater] */
export function widenedSpan(t: TimeFields): Span {
  const p = preferredSpan(t)
  return { start: p.start - t.flexEarlierMin, end: p.end + t.flexLaterMin }
}

/** Touching spans (one ends exactly when the other starts) count as overlapping. */
export function spansOverlap(a: Span, b: Span): boolean {
  return a.start <= b.end && b.start <= a.end
}

export function intersect(a: Span, b: Span): Span | null {
  const s = { start: Math.max(a.start, b.start), end: Math.min(a.end, b.end) }
  return s.start <= s.end ? s : null
}

export function contains(s: Span, at: number): boolean {
  return s.start <= at && at <= s.end
}

/** Minutes outside the preferred span: max(0, windowStart − t, t − windowEnd). */
export function adjustmentAt(t: TimeFields, at: number): number {
  const p = preferredSpan(t)
  return Math.max(0, p.start - at, at - p.end)
}

export function directionAt(t: TimeFields, at: number): Direction {
  const p = preferredSpan(t)
  if (at < p.start) return 'earlier'
  if (at > p.end) return 'later'
  return 'none'
}

export const roundUp = (min: number, step = TIME_STEP_MIN) => Math.ceil(min / step) * step
export const roundDown = (min: number, step = TIME_STEP_MIN) => Math.floor(min / step) * step

/** The earliest meeting time offered right now: 15 minutes ahead, rounded up to 5 minutes. */
export const earliestMeetingMin = (now: Date): number => roundUp(now.getTime() / 60_000 + MIN_LEAD_MIN)

export interface MeetingTime {
  /** Epoch minutes. */
  time: number
  adjA: number
  adjB: number
}

/**
 * The meeting time inside both widened spans that minimises max(adjA, adjB), then adjA + adjB,
 * then is the earliest such time. Always a multiple of 5 minutes. Null if the spans don't overlap
 * on a 5-minute mark. `notBefore` (epoch minutes, usually earliestMeetingMin(now)) stops it proposing
 * a time that is too soon.
 *
 * Both objectives are convex and piecewise linear, so the optimum is at one of the breakpoints:
 * the span edges, the preferred-span edges, or where one trip's adjustment equals the other's.
 */
export function bestMeetingTime(a: TimeFields, b: TimeFields, notBefore = -Infinity): MeetingTime | null {
  const overlap = intersect(widenedSpan(a), widenedSpan(b))
  if (!overlap) return null
  const lo = roundUp(Math.max(overlap.start, notBefore))
  const hi = roundDown(overlap.end)
  if (lo > hi) return null
  const pa = preferredSpan(a)
  const pb = preferredSpan(b)
  const raw = [
    lo,
    hi,
    pa.start,
    pa.end,
    pb.start,
    pb.end,
    (pa.start + pb.end) / 2,
    (pb.start + pa.end) / 2,
  ]
  const candidates = [
    ...new Set(
      raw.flatMap((x) => {
        const c = Math.min(hi, Math.max(lo, x))
        return [roundDown(c), roundUp(c)]
      }),
    ),
  ].sort((x, y) => x - y)

  let best: MeetingTime | null = null
  for (const time of candidates) {
    const adjA = adjustmentAt(a, time)
    const adjB = adjustmentAt(b, time)
    const worst = Math.max(adjA, adjB)
    const bestWorst = best ? Math.max(best.adjA, best.adjB) : Infinity
    if (!best || worst < bestWorst || (worst === bestWorst && adjA + adjB < best.adjA + best.adjB)) {
      best = { time, adjA, adjB }
    }
  }
  return best
}

/** The leave window ends within the next hour (and the trip hasn't expired): show "Leaving soon". */
export function leavingSoon(t: TimeFields, now: Date): boolean {
  return !isExpired(t, now) && toMin(t.windowEnd) <= now.getTime() / 60_000 + LEAVING_SOON_MIN
}

/** A trip has expired once even its latest acceptable time is in the past. */
export function isExpired(t: TimeFields, now: Date): boolean {
  return widenedSpan(t).end < now.getTime() / 60_000
}

/**
 * Builds a preferred span from form inputs in local time. If the end is at or before the
 * start (e.g. 11 PM to 1 AM), the end is taken to be on the next day.
 */
export function buildWindow(
  dateYmd: string,
  startHHmm: string,
  endHHmm: string,
): { windowStart: string; windowEnd: string; crossesMidnight: boolean } {
  const [y, m, d] = dateYmd.split('-').map(Number) as [number, number, number]
  const [sh, sm] = startHHmm.split(':').map(Number) as [number, number]
  const [eh, em] = endHHmm.split(':').map(Number) as [number, number]
  const start = new Date(y, m - 1, d, sh, sm)
  const end = new Date(y, m - 1, d, eh, em)
  const crossesMidnight = end.getTime() <= start.getTime()
  if (crossesMidnight) end.setDate(end.getDate() + 1)
  return { windowStart: start.toISOString(), windowEnd: end.toISOString(), crossesMidnight }
}
