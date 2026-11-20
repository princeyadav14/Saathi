import { describe, expect, it } from 'vitest'
import type { DbState } from '../data/repository'
import { acceptRequest, requestImpact, sendRequest } from './rides'
import { compromiseText, peopleText, seatsText, vehicleText } from './format'
import { at, NOW, trip, USERS } from './__fixtures__/personas'
import type { Trip } from '../data/types'

const stateWith = (trips: Trip[]): DbState => ({
  version: 1,
  seededAt: NOW.toISOString(),
  users: Object.values(USERS),
  trips,
  rides: [],
  requests: [],
})

const ask = (s: DbState, from: string, actor: string, opts: { to?: string; ride?: string; time?: string }) =>
  sendRequest(s, { actorUserId: actor, fromTripId: from, toTripId: opts.to, rideId: opts.ride, proposedTime: opts.time }, NOW)

function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error((r as unknown as { error: string }).error)
  return r as Extract<T, { ok: true }>
}

describe('Request times: 15 minutes ahead and on a 5-minute mark', () => {
  // "Now" is 9:00 AM on 10 Dec.
  const s = stateWith([
    trip('aman', { id: 'a', windowStart: at('09:00', 10), windowEnd: at('11:00', 10) }),
    trip('rohan', { id: 'r', windowStart: at('09:00', 10), windowEnd: at('11:00', 10) }),
  ])

  it('Asking for a meeting 10 minutes from now (9:10 AM) is refused', () => {
    expect(ask(s, 'r', 'rohan', { to: 'a', time: at('09:10', 10) })).toEqual({
      ok: false,
      error: 'Meeting time must be at least 15 minutes from now',
    })
  })
  it('Exactly 15 minutes from now (9:15 AM) is fine', () => {
    expect(ask(s, 'r', 'rohan', { to: 'a', time: at('09:15', 10) }).ok).toBe(true)
  })
  it('A time that is not on a 5-minute mark (9:17 AM) is refused', () => {
    expect(ask(s, 'r', 'rohan', { to: 'a', time: at('09:17', 10) })).toEqual({
      ok: false,
      error: 'Meeting times use 5-minute steps',
    })
  })
})

describe('Incoming requests show what accepting means for me', () => {
  // Aman wants 5–6 PM and can go 1 h earlier (auto or cab).
  // Ishaan (2 people, cab only) wants 4–4:45 PM and can go 30 min later.
  const amanT = trip('aman', { id: 'a', windowStart: at('17:00'), windowEnd: at('18:00'), flexEarlierMin: 60, vehiclePrefs: ['auto', 'cab'] })
  const ishaanT = trip('ishaan', { id: 'i', groupSize: 2, windowStart: at('16:00'), windowEnd: at('16:45'), flexLaterMin: 30, vehiclePrefs: ['cab'] })
  const sent = must(ask(stateWith([amanT, ishaanT]), 'i', 'ishaan', { to: 'a', time: at('16:50') }))

  it("Aman is told \"You'd leave 10 min earlier · They'd leave 5 min later\" at the 4:50 PM proposal", () => {
    expect(compromiseText(requestImpact(sent.state, sent.request)!)).toBe("You'd leave 10 min earlier · They'd leave 5 min later")
  })
  it('He also sees the vehicle and seats: "3 people · Fits in a cab · 1 seat left"', () => {
    const i = requestImpact(sent.state, sent.request)!
    expect(`${peopleText(i.totalPeople)} · ${vehicleText(i.vehicle)} · ${seatsText(i.seatsLeft)}`).toBe(
      '3 people · Fits in a cab · 1 seat left',
    )
  })
  it("A proposal inside Aman's own span says no change for him: only the requester moves", () => {
    const r = must(ask(stateWith([amanT, ishaanT]), 'i', 'ishaan', { to: 'a', time: at('17:05') }))
    const i = requestImpact(r.state, r.request)!
    expect(i.myAdjustmentMin).toBe(0)
    expect(compromiseText(i)).toBe("They'd leave 20 min later")
  })
  it("For a join request, the host sees the ride's fixed vehicle and the seats left after the newcomer", () => {
    const host = trip('aman', { id: 'h', windowStart: at('17:00'), windowEnd: at('18:00'), vehiclePrefs: ['cab'] })
    const rohan = trip('rohan', { id: 'r', groupSize: 2, windowStart: at('17:30'), windowEnd: at('18:30'), vehiclePrefs: ['cab'] })
    const ishaan = trip('ishaan', { id: 'i2', windowStart: at('17:00'), windowEnd: at('18:00'), vehiclePrefs: ['cab'] })
    const first = must(ask(stateWith([host, rohan, ishaan]), 'r', 'rohan', { to: 'h', time: at('17:30') }))
    const formed = must(acceptRequest(first.state, first.request.id, 'aman', NOW))
    const join = must(ask(formed.state, 'i2', 'ishaan', { ride: formed.ride.id }))
    const i = requestImpact(join.state, join.request)!
    expect([i.totalPeople, i.vehicle, i.seatsLeft]).toEqual([4, 'cab', 0])
  })
})
