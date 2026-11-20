import { describe, expect, it } from 'vitest'
import type { DbState } from '../data/repository'
import type { Trip } from '../data/types'
import { acceptRequest, cancelTrip, declineRequest, postTrip, sendRequest } from './rides'
import { findMatches } from './matching'
import { matchContext } from '../data/repository'
import { at, NOW, trip, USERS } from './__fixtures__/personas'

/** Aman (1, 5–6 PM to Central) gets requests from Rohan (2) and Ishaan (1); Arjun is going elsewhere. */
function world(extra: Trip[] = []): DbState {
  return {
    version: 1,
    seededAt: NOW.toISOString(),
    users: Object.values(USERS),
    trips: [
      trip('aman', { id: 'aman-t', vehiclePrefs: ['cab'] }),
      trip('rohan', { id: 'rohan-t', groupSize: 2, windowStart: at('17:30'), windowEnd: at('18:30') }),
      trip('ishaan', { id: 'ishaan-t', windowStart: at('17:00'), windowEnd: at('17:45') }),
      trip('meera', { id: 'meera-t', toPlaceId: 'z-square' }),
      trip('arjun', { id: 'arjun-t', toPlaceId: 'lucknow-airport' }),
      ...extra,
    ],
    rides: [],
    requests: [],
  }
}

function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error((r as unknown as { error: string }).error)
  return r as Extract<T, { ok: true }>
}

const ask = (s: DbState, from: string, actor: string, opts: { to?: string; ride?: string; time?: string }) =>
  sendRequest(s, { actorUserId: actor, fromTripId: from, toTripId: opts.to, rideId: opts.ride, proposedTime: opts.time }, NOW)

describe('Sending a request', () => {
  it('Rohan asks to share with Aman at 5:30 PM: the request is pending', () => {
    const r = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    expect(r.request.status).toBe('pending')
  })
  it('Rohan cannot send a request from Aman’s trip', () => {
    expect(ask(world(), 'aman-t', 'rohan', { to: 'rohan-t', time: at('17:30') }).ok).toBe(false)
  })
  it('Arjun (Lucknow Airport) cannot ask Aman (Central): the destinations are not on one route', () => {
    expect(ask(world(), 'arjun-t', 'arjun', { to: 'aman-t', time: at('17:30') })).toEqual({
      ok: false,
      error: 'Your destinations are not on the same route',
    })
  })
  it('A proposed time outside either span is refused', () => {
    expect(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('18:15') }).ok).toBe(false)
  })
  it('The same request cannot be sent twice while pending', () => {
    const s = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') })).state
    expect(ask(s, 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:45') }).ok).toBe(false)
  })
})

describe('Accepting forms a ride', () => {
  const sent = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))

  it('Only Aman (the trip owner) can accept Rohan’s request', () => {
    expect(acceptRequest(sent.state, sent.request.id, 'rohan', NOW).ok).toBe(false)
  })
  it('When Aman accepts, a cab ride forms at 5:30 PM with 3 people and 1 seat left; Aman is host', () => {
    const r = must(acceptRequest(sent.state, sent.request.id, 'aman', NOW))
    expect(r.ride).toMatchObject({ vehicle: 'cab', meetingTime: at('17:30'), totalPeople: 3, hostTripId: 'aman-t' })
    expect(r.state.requests[0]!.status).toBe('accepted')
    expect(r.state.trips.find((t) => t.id === 'aman-t')!.status).toBe('open')
  })
  it('Accepting closes the other pending requests to and from those trips, with a reason', () => {
    let s = sent.state
    s = must(ask(s, 'ishaan-t', 'ishaan', { to: 'rohan-t', time: at('17:30') })).state
    s = must(ask(s, 'meera-t', 'meera', { to: 'aman-t', time: at('17:00') })).state
    const after = must(acceptRequest(s, sent.request.id, 'aman', NOW)).state
    const byFrom = (id: string) => after.requests.find((r) => r.fromTripId === id)!
    expect(byFrom('ishaan-t')).toMatchObject({ status: 'declined', reason: 'They have already joined a ride' })
    expect(byFrom('meera-t')).toMatchObject({ status: 'declined', reason: 'They have already joined a ride' })
  })
  it('Aman and Rohan disappear from search as individuals; their ride shows instead', () => {
    const s = must(acceptRequest(sent.state, sent.request.id, 'aman', NOW)).state
    const ms = findMatches(s.trips.find((t) => t.id === 'ishaan-t')!, matchContext(s, NOW))
    const ids = ms.map((m) => (m.target.type === 'trip' ? m.target.trip.id : m.target.ride.id))
    expect(ids).not.toContain('aman-t')
    expect(ids).not.toContain('rohan-t')
    expect(ms.some((m) => m.target.type === 'ride')).toBe(true)
  })
  it('Aman can decline instead, and no ride forms', () => {
    const r = must(declineRequest(sent.state, sent.request.id, 'aman'))
    expect(r.state.requests[0]!.status).toBe('declined')
    expect(r.state.rides).toEqual([])
  })
})

describe('Joining a ride until it is full', () => {
  function rideState() {
    const sent = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    const acc = must(acceptRequest(sent.state, sent.request.id, 'aman', NOW))
    return { state: acc.state, rideId: acc.ride.id }
  }

  it('Ishaan asks to join; the time is the ride’s 5:30 PM; Aman (host) accepts; the cab is now full', () => {
    const { state, rideId } = rideState()
    const req = must(ask(state, 'ishaan-t', 'ishaan', { ride: rideId }))
    expect(Date.parse(req.request.proposedTime)).toBe(Date.parse(at('17:30')))
    const r = must(acceptRequest(req.state, req.request.id, 'aman', NOW))
    expect(r.ride.totalPeople).toBe(4)
    expect(r.state.trips.filter((t) => r.ride.tripIds.includes(t.id)).every((t) => t.status === 'full')).toBe(true)
  })
  it('Rohan (a member, not the host) cannot accept join requests', () => {
    const { state, rideId } = rideState()
    const req = must(ask(state, 'ishaan-t', 'ishaan', { ride: rideId }))
    expect(acceptRequest(req.state, req.request.id, 'rohan', NOW).ok).toBe(false)
  })
  it('Once the cab is full, other pending join requests are declined with "The ride is full"', () => {
    const { state, rideId } = rideState()
    let s = must(ask(state, 'ishaan-t', 'ishaan', { ride: rideId })).state
    const meera = must(ask(s, 'meera-t', 'meera', { ride: rideId }))
    s = meera.state
    const ishaanReq = s.requests.find((r) => r.fromTripId === 'ishaan-t' && r.status === 'pending')!
    s = must(acceptRequest(s, ishaanReq.id, 'aman', NOW)).state
    expect(s.requests.find((r) => r.id === meera.request.id)).toMatchObject({ status: 'declined', reason: 'The ride is full' })
  })
})

describe('Cancelling', () => {
  function fullRide() {
    let s = world()
    const a = must(ask(s, 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    const ride = must(acceptRequest(a.state, a.request.id, 'aman', NOW))
    const j = must(ask(ride.state, 'ishaan-t', 'ishaan', { ride: ride.ride.id }))
    s = must(acceptRequest(j.state, j.request.id, 'aman', NOW)).state
    return { s, rideId: ride.ride.id }
  }

  it('When Ishaan (a member) cancels, his seat frees up and the ride is open again', () => {
    const { s, rideId } = fullRide()
    const after = must(cancelTrip(s, 'ishaan-t', 'ishaan', NOW)).state
    const ride = after.rides.find((r) => r.id === rideId)!
    expect(ride.totalPeople).toBe(3)
    expect(after.trips.find((t) => t.id === 'aman-t')!.status).toBe('open')
  })
  it('When Aman (the host) cancels, the ride ends and Rohan and Ishaan are open to match again', () => {
    const { s } = fullRide()
    const after = must(cancelTrip(s, 'aman-t', 'aman', NOW)).state
    expect(after.rides).toEqual([])
    expect(after.trips.find((t) => t.id === 'rohan-t')!.status).toBe('open')
    const rohan = after.trips.find((t) => t.id === 'rohan-t')!
    expect(findMatches(rohan, matchContext(after, NOW)).map((m) => (m.target.type === 'trip' ? m.target.trip.id : ''))).toContain('ishaan-t')
  })
  it('Cancelling withdraws my pending requests', () => {
    const sent = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    const after = must(cancelTrip(sent.state, 'rohan-t', 'rohan', NOW)).state
    expect(after.requests[0]).toMatchObject({ status: 'withdrawn', reason: 'Trip was cancelled' })
  })
  it('Nobody can cancel someone else’s trip', () => {
    expect(cancelTrip(world(), 'aman-t', 'rohan', NOW).ok).toBe(false)
  })
})

describe('When a ride shrinks to one trip, it ends and that trip is open again', () => {
  it('Rohan leaves a two-trip ride: Aman’s trip goes back to "open", the ride ends, and Aman shows up in search again', () => {
    const sent = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    const formed = must(acceptRequest(sent.state, sent.request.id, 'aman', NOW)).state
    const after = must(cancelTrip(formed, 'rohan-t', 'rohan', NOW)).state
    expect(after.rides).toEqual([])
    expect(after.trips.find((t) => t.id === 'aman-t')!.status).toBe('open')
    const ishaan = after.trips.find((t) => t.id === 'ishaan-t')!
    const ids = findMatches(ishaan, matchContext(after, NOW)).map((m) => (m.target.type === 'trip' ? m.target.trip.id : m.target.ride.id))
    expect(ids).toContain('aman-t')
  })
  it('A full ride of three where a non-host leaves keeps going with the host, and the freed seat reopens the trips', () => {
    const a = must(ask(world(), 'rohan-t', 'rohan', { to: 'aman-t', time: at('17:30') }))
    const ride = must(acceptRequest(a.state, a.request.id, 'aman', NOW))
    const j = must(ask(ride.state, 'ishaan-t', 'ishaan', { ride: ride.ride.id }))
    const full = must(acceptRequest(j.state, j.request.id, 'aman', NOW)).state
    expect(full.trips.find((t) => t.id === 'aman-t')!.status).toBe('full')
    const after = must(cancelTrip(full, 'ishaan-t', 'ishaan', NOW)).state
    expect(after.rides).toHaveLength(1)
    expect(after.trips.find((t) => t.id === 'aman-t')!.status).toBe('open')
  })
})

describe('Posting a trip', () => {
  it('A valid trip from Kabir is added as open', () => {
    const r = must(postTrip(world(), { ...trip('kabir'), id: undefined, status: undefined }, 'kabir', NOW))
    expect(r.trip.status).toBe('open')
    expect(r.state.trips).toHaveLength(world().trips.length + 1)
  })
  it('A trip whose time has already passed is refused', () => {
    expect(postTrip(world(), trip('kabir', { windowStart: at('06:00', 10), windowEnd: at('07:00', 10) }), 'kabir', NOW)).toEqual({
      ok: false,
      error: 'That time has already passed',
    })
  })
  it('Nobody can post a trip as someone else', () => {
    expect(postTrip(world(), trip('aman'), 'kabir', NOW).ok).toBe(false)
  })
})
