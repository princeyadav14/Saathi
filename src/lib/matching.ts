import type { Place, Ride, Trip, TripStatus, User, VehicleType } from '../data/types'
import { ALL_VEHICLES } from '../config/vehicles'
import {
  adjustmentAt,
  bestMeetingTime,
  buildWindow,
  contains,
  directionAt,
  fromMin,
  isExpired,
  toMin,
  widenedSpan,
  type Direction,
} from './time'
import { routeCompatible } from './route'
import { planJoin, planVehicle } from './capacity'

/**
 * Matching rules (CLAUDE.md §6). Pure functions: everything they need comes in through
 * the context, so the same code runs against localStorage today and a backend later.
 */

export interface MatchContext {
  places: Record<string, Place>
  users: Record<string, User>
  trips: Trip[]
  rides: Ride[]
  now: Date
}

/** A trip being matched. A search is a trip that hasn't been posted, so it has no id yet. */
export type TripSpec = Omit<Trip, 'id' | 'status' | 'createdAt'> & { id?: string; status?: TripStatus }

export type MatchKind = 'perfect' | 'flexible'

export type MatchTarget = { type: 'trip'; trip: Trip } | { type: 'ride'; ride: Ride; trips: Trip[] }

export interface Match {
  target: MatchTarget
  kind: MatchKind
  meetingTime: string
  myAdjustmentMin: number
  theirAdjustmentMin: number
  adjustmentDirection: { me: Direction; them: Direction }
  sameDestination: boolean
  /** Place ids in the order people get dropped. */
  dropOrder: string[]
  vehicleNeeded: VehicleType
  seatsLeftAfter: number
  totalPeopleAfter: number
}

/** Why a candidate was not a match. Used by tests (evals) and to explain empty results. */
export type RejectReason =
  | 'self' // it's your own trip
  | 'notOpen' // cancelled or full
  | 'expired' // its latest acceptable time has passed
  | 'inRide' // already part of a ride; the ride is shown instead
  | 'gender' // a same-gender-only preference isn't met
  | 'time' // widened spans don't overlap
  | 'pickup' // different pickup places
  | 'route' // destinations not on one route in the same direction
  | 'vehicle' // no vehicle everyone accepts can seat everyone
  | 'unknownPlace'

export type MatchOutcome = { ok: true; match: Match } | { ok: false; reason: RejectReason }

const reject = (reason: RejectReason): MatchOutcome => ({ ok: false, reason })

/** Same-gender-only from either side: then everyone must have the same, stated gender. */
export function genderCompatible(parties: { user?: User; sameGenderOnly: boolean }[]): boolean {
  if (!parties.some((p) => p.sameGenderOnly)) return true
  const genders = parties.map((p) => p.user?.gender)
  return genders.every((g) => g !== undefined && g === genders[0])
}

const knownPlaces = (legs: Pick<Trip, 'fromPlaceId' | 'toPlaceId'>[], ctx: MatchContext) =>
  legs.every((l) => ctx.places[l.fromPlaceId] && ctx.places[l.toPlaceId])

export function rideOfTrip(tripId: string | undefined, rides: Ride[]): Ride | undefined {
  return tripId === undefined ? undefined : rides.find((r) => r.tripIds.includes(tripId))
}

const nowMin = (ctx: MatchContext) => ctx.now.getTime() / 60_000

/** Me (a posted trip or a search) against one open trip. */
export function evaluateTrip(me: TripSpec, other: Trip, ctx: MatchContext): MatchOutcome {
  if (other.userId === me.userId || other.id === me.id) return reject('self')
  if (other.status !== 'open') return reject('notOpen')
  if (isExpired(other, ctx.now)) return reject('expired')
  if (rideOfTrip(other.id, ctx.rides)) return reject('inRide')

  const parties = [me, other].map((t) => ({ user: ctx.users[t.userId], sameGenderOnly: t.sameGenderOnly }))
  if (!genderCompatible(parties)) return reject('gender')

  const meeting = bestMeetingTime(me, other, nowMin(ctx))
  if (!meeting) return reject('time')

  if (!knownPlaces([me, other], ctx)) return reject('unknownPlace')
  const route = routeCompatible([me, other])
  if (!route.compatible) return reject(route.reason)

  const total = me.groupSize + other.groupSize
  const plan = planVehicle(total, [me.vehiclePrefs, other.vehiclePrefs])
  if (!plan) return reject('vehicle')

  return {
    ok: true,
    match: {
      target: { type: 'trip', trip: other },
      kind: meeting.adjA === 0 && meeting.adjB === 0 ? 'perfect' : 'flexible',
      meetingTime: fromMin(meeting.time),
      myAdjustmentMin: meeting.adjA,
      theirAdjustmentMin: meeting.adjB,
      adjustmentDirection: { me: directionAt(me, meeting.time), them: directionAt(other, meeting.time) },
      sameDestination: route.sameDestination,
      dropOrder: route.dropOrder,
      vehicleNeeded: plan.vehicle,
      seatsLeftAfter: plan.seatsLeft,
      totalPeopleAfter: total,
    },
  }
}

export function rideMembers(ride: Ride, trips: Trip[]): Trip[] {
  return ride.tripIds
    .map((id) => trips.find((t) => t.id === id))
    .filter((t): t is Trip => t !== undefined && t.status !== 'cancelled')
}

/** Me against an existing ride. Its meeting time and vehicle are fixed; I must fit both. */
export function evaluateRide(me: TripSpec, ride: Ride, ctx: MatchContext): MatchOutcome {
  const members = rideMembers(ride, ctx.trips)
  if (members.length === 0) return reject('notOpen')
  if (members.some((t) => t.userId === me.userId || t.id === me.id)) return reject('self')

  const meeting = toMin(ride.meetingTime)
  if (meeting < nowMin(ctx)) return reject('expired')

  const parties = [me, ...members].map((t) => ({ user: ctx.users[t.userId], sameGenderOnly: t.sameGenderOnly }))
  if (!genderCompatible(parties)) return reject('gender')

  if (!contains(widenedSpan(me), meeting)) return reject('time')

  if (!knownPlaces([...members, me], ctx)) return reject('unknownPlace')
  const route = routeCompatible([...members, me])
  if (!route.compatible) return reject(route.reason)

  const total = ride.totalPeople + me.groupSize
  const plan = planJoin(ride.vehicle, total, me.vehiclePrefs)
  if (!plan) return reject('vehicle')

  const myAdj = adjustmentAt(me, meeting)
  return {
    ok: true,
    match: {
      target: { type: 'ride', ride, trips: members },
      kind: myAdj === 0 ? 'perfect' : 'flexible',
      meetingTime: ride.meetingTime,
      myAdjustmentMin: myAdj,
      theirAdjustmentMin: 0,
      adjustmentDirection: { me: directionAt(me, meeting), them: 'none' },
      sameDestination: route.sameDestination,
      dropOrder: route.dropOrder,
      vehicleNeeded: plan.vehicle,
      seatsLeftAfter: plan.seatsLeft,
      totalPeopleAfter: total,
    },
  }
}

/** Ranking: perfect first → lower total adjustment → same destination → fewer stops → earlier time. */
export function compareMatches(a: Match, b: Match): number {
  if (a.kind !== b.kind) return a.kind === 'perfect' ? -1 : 1
  const adj = a.myAdjustmentMin + a.theirAdjustmentMin - (b.myAdjustmentMin + b.theirAdjustmentMin)
  if (adj !== 0) return adj
  if (a.sameDestination !== b.sameDestination) return a.sameDestination ? -1 : 1
  const stops = a.dropOrder.length - b.dropOrder.length
  if (stops !== 0) return stops
  const time = Date.parse(a.meetingTime) - Date.parse(b.meetingTime)
  if (time !== 0) return time
  return targetId(a).localeCompare(targetId(b))
}

const targetId = (m: Match) => (m.target.type === 'trip' ? m.target.trip.id : m.target.ride.id)

/** Stable key for a match target, e.g. "trip:t03" or "ride:ride-1". */
export const targetKey = (m: Match) => `${m.target.type}:${targetId(m)}`

/**
 * All matches for me: open trips not yet in a ride, plus rides with room.
 * If my own trip is already in a ride, there's nothing to search for: others can join my ride,
 * but merging two rides is out of scope.
 */
export function findMatches(me: TripSpec, ctx: MatchContext): Match[] {
  if (rideOfTrip(me.id, ctx.rides)) return []
  const matches: Match[] = []
  for (const trip of ctx.trips) {
    const r = evaluateTrip(me, trip, ctx)
    if (r.ok) matches.push(r.match)
  }
  for (const ride of ctx.rides) {
    const r = evaluateRide(me, ride, ctx)
    if (r.ok) matches.push(r.match)
  }
  return matches.sort(compareMatches)
}

/**
 * A search without posting: the whole chosen day, no flexibility of my own, any vehicle.
 * Trips on other days still show up as Flexible if *they* can move to my day.
 */
export function searchSpec(input: {
  userId: string
  fromPlaceId: string
  toPlaceId: string
  dateYmd: string
  groupSize: number
}): TripSpec {
  // Midnight to midnight: an end equal to the start is read as the next day.
  const { windowStart, windowEnd } = buildWindow(input.dateYmd, '00:00', '00:00')
  return {
    userId: input.userId,
    fromPlaceId: input.fromPlaceId,
    toPlaceId: input.toPlaceId,
    windowStart,
    windowEnd,
    flexEarlierMin: 0,
    flexLaterMin: 0,
    groupSize: input.groupSize,
    vehiclePrefs: [...ALL_VEHICLES],
    sameGenderOnly: false,
  }
}
