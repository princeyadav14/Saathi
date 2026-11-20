import type { Ride, RideRequest, Trip } from '../data/types'
import { matchContext, type DbState } from '../data/repository'
import { capacityOf, planVehicle } from './capacity'
import { evaluateRide, evaluateTrip, rideMembers, rideOfTrip, type RejectReason, type TripSpec } from './matching'
import { adjustmentAt, contains, directionAt, earliestMeetingMin, isExpired, toMin, widenedSpan, type Direction } from './time'
import { TIME_STEP_MIN } from '../config/rules'
import type { VehicleType } from '../data/types'
import { validateTrip } from './validation'

/**
 * What can happen to requests and rides: send, accept, decline, cancel.
 * Pure: each takes the current state and returns a new one (or an error message).
 *
 * Simplifications for the prototype (CLAUDE.md §5):
 * - The vehicle is fixed when a ride forms; no upgrades.
 * - The trip that accepted the first request is the host and accepts join requests.
 * - If the host cancels, the ride ends. A ride left with one trip also ends.
 */

export type OpResult<T = object> = ({ ok: true; state: DbState } & T) | { ok: false; error: string }

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error })

let counter = 0
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`

const REASON_TEXT: Record<RejectReason, string> = {
  self: "You can't share a ride with yourself",
  notOpen: 'That trip is no longer open',
  expired: 'That trip has already left',
  inRide: 'They have already joined a ride',
  gender: 'A same-gender preference rules this out',
  time: "Your times don't overlap",
  pickup: 'You are not starting from the same place',
  route: 'Your destinations are not on the same route',
  vehicle: 'Not enough seats in a vehicle you both accept',
  unknownPlace: 'Unknown place',
}

const findTrip = (s: DbState, id: string | undefined) => s.trips.find((t) => t.id === id)
const findRide = (s: DbState, id: string | undefined) => s.rides.find((r) => r.id === id)

/** Who answers a request: the owner of the target trip, or of the ride's host trip. */
export function requestOwnerId(s: DbState, req: RideRequest): string | undefined {
  const target = req.rideId ? findTrip(s, findRide(s, req.rideId)?.hostTripId) : findTrip(s, req.toTripId)
  return target?.userId
}

/** Re-checks a request against the current state. Null = still valid. */
function requestProblem(s: DbState, req: RideRequest, now: Date): string | null {
  const from = findTrip(s, req.fromTripId)
  if (!from || from.status === 'cancelled') return 'Trip was cancelled'
  if (rideOfTrip(from.id, s.rides)) return "You're already in a ride"
  const ctx = matchContext(s, now)
  if (req.rideId) {
    const ride = findRide(s, req.rideId)
    if (!ride) return 'That ride has ended'
    const r = evaluateRide(from, ride, ctx)
    if (!r.ok) return r.reason === 'vehicle' ? 'The ride is full' : REASON_TEXT[r.reason]
    return null
  }
  const to = findTrip(s, req.toTripId)
  if (!to) return 'That trip no longer exists'
  const r = evaluateTrip(from, to, ctx)
  if (!r.ok) return REASON_TEXT[r.reason]
  const t = toMin(req.proposedTime)
  if (!contains(widenedSpan(from), t) || !contains(widenedSpan(to), t)) return "The proposed time doesn't suit both trips"
  return null
}

/**
 * Keeps the state consistent after any change: trip status follows its ride (full / open),
 * and pending requests that no longer make sense are closed with a reason.
 */
function tidy(s: DbState, now: Date): DbState {
  const trips = s.trips.map((t): Trip => {
    if (t.status === 'cancelled') return t
    const ride = rideOfTrip(t.id, s.rides)
    const full = ride ? ride.totalPeople >= capacityOf(ride.vehicle) : false
    return { ...t, status: full ? 'full' : 'open' }
  })
  let state: DbState = { ...s, trips }
  const requests = state.requests.map((req): RideRequest => {
    if (req.status !== 'pending') return req
    const problem = requestProblem(state, req, now)
    if (!problem) return req
    const fromGone = problem === 'Trip was cancelled' || problem === "You're already in a ride"
    return { ...req, status: fromGone ? 'withdrawn' : 'declined', reason: problem }
  })
  state = { ...state, requests }
  return state
}

/** Post a new trip after validating it like the form does. */
export function postTrip(s: DbState, spec: TripSpec, actorUserId: string, now: Date): OpResult<{ trip: Trip }> {
  const user = s.users.find((u) => u.id === actorUserId)
  if (!user || spec.userId !== actorUserId) return fail('Sign in to post a trip')
  const firstError = Object.values(validateTrip(spec, user))[0]
  if (firstError) return fail(firstError)
  if (isExpired(spec, now)) return fail('That time has already passed')
  const trip: Trip = { ...spec, id: newId('trip'), status: 'open', createdAt: now.toISOString() }
  return { ok: true, state: { ...s, trips: [...s.trips, trip] }, trip }
}

/** Pending requests waiting for this user to accept or decline. */
export const incomingRequests = (s: DbState, userId: string): RideRequest[] =>
  s.requests.filter((r) => r.status === 'pending' && requestOwnerId(s, r) === userId)

/** Requests this user sent from any of their trips, newest first. */
export const outgoingRequests = (s: DbState, userId: string): RideRequest[] => {
  const mine = new Set(s.trips.filter((t) => t.userId === userId).map((t) => t.id))
  return s.requests.filter((r) => mine.has(r.fromTripId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Send a request to share with a trip, or to join a ride (proposed time = the ride's time). */
export function sendRequest(
  s: DbState,
  input: { actorUserId: string; fromTripId: string; toTripId?: string; rideId?: string; proposedTime?: string },
  now: Date,
): OpResult<{ request: RideRequest }> {
  const from = findTrip(s, input.fromTripId)
  if (!from || from.userId !== input.actorUserId) return fail('You can only send requests from your own trip')
  if (!input.toTripId === !input.rideId) return fail('Choose either a trip or a ride')

  let proposedTime = input.proposedTime
  if (input.rideId) proposedTime = findRide(s, input.rideId)?.meetingTime
  if (!proposedTime) return fail('Pick a time')

  const duplicate = s.requests.some(
    (r) =>
      r.status === 'pending' &&
      r.fromTripId === from.id &&
      (input.rideId ? r.rideId === input.rideId : r.toTripId === input.toTripId),
  )
  if (duplicate) return fail('You already have a pending request here')

  const request: RideRequest = {
    id: newId('req'),
    fromTripId: from.id,
    ...(input.toTripId ? { toTripId: input.toTripId } : { rideId: input.rideId }),
    proposedTime,
    status: 'pending',
    createdAt: now.toISOString(),
  }
  if (toMin(proposedTime) < earliestMeetingMin(now)) return fail('Meeting time must be at least 15 minutes from now')
  if (toMin(proposedTime) % TIME_STEP_MIN !== 0) return fail('Meeting times use 5-minute steps')
  const problem = requestProblem(s, request, now)
  if (problem) return fail(problem)
  return { ok: true, state: { ...s, requests: [...s.requests, request] }, request }
}

/** Accept: forms a new ride (trip target) or adds the requester to the ride (ride target). */
export function acceptRequest(s: DbState, requestId: string, actorUserId: string, now: Date): OpResult<{ ride: Ride }> {
  const req = s.requests.find((r) => r.id === requestId)
  if (!req || req.status !== 'pending') return fail('This request is no longer pending')
  if (requestOwnerId(s, req) !== actorUserId) return fail('Only the trip owner or ride host can accept')
  const problem = requestProblem(s, req, now)
  if (problem) return fail(problem)

  const from = findTrip(s, req.fromTripId)!
  let ride: Ride
  let rides: Ride[]
  if (req.rideId) {
    const existing = findRide(s, req.rideId)!
    ride = { ...existing, tripIds: [...existing.tripIds, from.id], totalPeople: existing.totalPeople + from.groupSize }
    rides = s.rides.map((r) => (r.id === ride.id ? ride : r))
  } else {
    const to = findTrip(s, req.toTripId)!
    const total = to.groupSize + from.groupSize
    const plan = planVehicle(total, [to.vehiclePrefs, from.vehiclePrefs])!
    ride = {
      id: newId('ride'),
      tripIds: [to.id, from.id],
      hostTripId: to.id,
      vehicle: plan.vehicle,
      meetingTime: req.proposedTime,
      totalPeople: total,
    }
    rides = [...s.rides, ride]
  }
  const requests = s.requests.map((r): RideRequest => (r.id === req.id ? { ...r, status: 'accepted' } : r))
  return { ok: true, state: tidy({ ...s, rides, requests }, now), ride }
}

export function declineRequest(s: DbState, requestId: string, actorUserId: string): OpResult {
  const req = s.requests.find((r) => r.id === requestId)
  if (!req || req.status !== 'pending') return fail('This request is no longer pending')
  if (requestOwnerId(s, req) !== actorUserId) return fail('Only the trip owner or ride host can decline')
  return { ok: true, state: { ...s, requests: s.requests.map((r) => (r.id === req.id ? { ...r, status: 'declined' } : r)) } }
}

/** Cancel my trip. Leaving a ride frees the seats; if the host leaves, the ride ends. */
export function cancelTrip(s: DbState, tripId: string, actorUserId: string, now: Date): OpResult {
  const trip = findTrip(s, tripId)
  if (!trip || trip.userId !== actorUserId) return fail('You can only cancel your own trip')
  if (trip.status === 'cancelled') return fail('This trip is already cancelled')

  const trips = s.trips.map((t): Trip => (t.id === tripId ? { ...t, status: 'cancelled' } : t))
  let rides = s.rides
  const ride = rideOfTrip(tripId, s.rides)
  if (ride) {
    const remaining = ride.tripIds.filter((id) => id !== tripId)
    if (ride.hostTripId === tripId || remaining.length < 2) {
      rides = s.rides.filter((r) => r.id !== ride.id)
    } else {
      const updated = { ...ride, tripIds: remaining, totalPeople: ride.totalPeople - trip.groupSize }
      rides = s.rides.map((r) => (r.id === ride.id ? updated : r))
    }
  }
  return { ok: true, state: tidy({ ...s, trips, rides }, now) }
}

export interface RequestImpact {
  meetingTime: string
  myAdjustmentMin: number
  theirAdjustmentMin: number
  adjustmentDirection: { me: Direction; them: Direction }
  totalPeople: number
  vehicle: VehicleType
  seatsLeft: number
}

/**
 * What accepting a request means for the person who answers it: how far they and the requester
 * move from their preferred spans, and the vehicle and seats the shared ride would have.
 * For a ride, the answerer is the host trip and the vehicle is the ride's fixed one.
 */
export function requestImpact(s: DbState, req: RideRequest): RequestImpact | null {
  const from = findTrip(s, req.fromTripId)
  const ride = req.rideId ? findRide(s, req.rideId) : undefined
  const mine = ride ? findTrip(s, ride.hostTripId) : findTrip(s, req.toTripId)
  if (!from || !mine) return null
  const t = toMin(req.proposedTime)
  const totalPeople = (ride ? ride.totalPeople : mine.groupSize) + from.groupSize
  const vehicle = ride ? ride.vehicle : planVehicle(totalPeople, [mine.vehiclePrefs, from.vehiclePrefs])?.vehicle
  if (!vehicle) return null
  return {
    meetingTime: req.proposedTime,
    myAdjustmentMin: adjustmentAt(mine, t),
    theirAdjustmentMin: adjustmentAt(from, t),
    adjustmentDirection: { me: directionAt(mine, t), them: directionAt(from, t) },
    totalPeople,
    vehicle,
    seatsLeft: capacityOf(vehicle) - totalPeople,
  }
}

/** Seats left in a ride. */
export const seatsLeft = (ride: Ride) => capacityOf(ride.vehicle) - ride.totalPeople

export { rideMembers }
