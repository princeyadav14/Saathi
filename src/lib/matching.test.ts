import { describe, expect, it } from 'vitest'
import { evaluateRide, evaluateTrip, findMatches, searchSpec, type Match } from './matching'
import { compromiseText, routeText, vehicleText } from './format'
import { PLACES_BY_ID } from '../config/places'
import { at, ctx, ride, trip } from './__fixtures__/personas'

const names = (ms: Match[]) => ms.map((m) => (m.target.type === 'trip' ? m.target.trip.id : m.target.ride.id))

describe('Perfect and flexible matches', () => {
  it('Aman (5–6 PM) and Rohan (5:30–6:30 PM), both to Kanpur Central, are a Perfect match at 5:30 PM', () => {
    const aman = trip('aman')
    const rohan = trip('rohan', { windowStart: at('17:30'), windowEnd: at('18:30') })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.match.kind).toBe('perfect')
    expect(r.match.meetingTime).toBe(new Date(at('17:30')).toISOString())
    expect(compromiseText(r.match)).toBe('No change for either of you')
  })

  it('Aman (5–6 PM, can leave 30 min early) matches Rohan leaving 4:30–4:45 PM as Flexible: "You\'d leave 15 min earlier"', () => {
    const aman = trip('aman', { flexEarlierMin: 30 })
    const rohan = trip('rohan', { windowStart: at('16:30'), windowEnd: at('16:45') })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan]))
    expect(r.ok && r.match.kind).toBe('flexible')
    if (r.ok) expect(compromiseText(r.match)).toBe("You'd leave 15 min earlier")
  })

  it('Without that flex, Aman and Rohan (4:30–4:45 PM) do not match at all', () => {
    const aman = trip('aman')
    const rohan = trip('rohan', { windowStart: at('16:30'), windowEnd: at('16:45') })
    expect(evaluateTrip(aman, rohan, ctx([aman, rohan]))).toEqual({ ok: false, reason: 'time' })
  })

  it('Aman (5–6 PM, can go 1 h later) and Rohan (7–8 PM, can go 1 h earlier) split it: "You\'d leave 30 min later · They\'d leave 30 min earlier"', () => {
    const aman = trip('aman', { flexLaterMin: 60 })
    const rohan = trip('rohan', { windowStart: at('19:00'), windowEnd: at('20:00'), flexEarlierMin: 60 })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan]))
    expect(r.ok).toBe(true)
    if (r.ok) expect(compromiseText(r.match)).toBe("You'd leave 30 min later · They'd leave 30 min earlier")
  })

  it('Meera (13 Dec 6–7 PM, can leave a day early) shows up for Aman (12 Dec 5–6 PM): "They\'d leave 1 day earlier"', () => {
    const aman = trip('aman')
    const meera = trip('meera', { windowStart: at('18:00', 13), windowEnd: at('19:00', 13), flexEarlierMin: 1440 })
    const r = evaluateTrip(aman, meera, ctx([aman, meera]))
    expect(r.ok).toBe(true)
    if (r.ok) expect(compromiseText(r.match)).toBe("They'd leave 1 day earlier")
  })
})

describe('Different destination, same way', () => {
  it('Meera going to Z Square shares with Aman going to Kanpur Central: Z Square is on the way', () => {
    const aman = trip('aman')
    const meera = trip('meera', { toPlaceId: 'z-square' })
    const r = evaluateTrip(aman, meera, ctx([aman, meera]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.match.sameDestination).toBe(false)
    expect(r.match.dropOrder).toEqual(['z-square', 'kanpur-central'])
    expect(routeText(r.match.dropOrder, aman.toPlaceId, PLACES_BY_ID)).toBe('Drops at Z Square first, then goes on to Central')
  })
  it('Aman going to Kanpur Central and Arjun going to Lucknow Airport are not on one route, so no match', () => {
    const aman = trip('aman')
    const arjun = trip('arjun', { toPlaceId: 'lucknow-airport' })
    expect(evaluateTrip(aman, arjun, ctx([aman, arjun]))).toEqual({ ok: false, reason: 'route' })
  })
  it('Return trip: Rohan (Central → campus) and Ishaan (Central → Rawatpur) share; Ishaan is dropped first', () => {
    const rohan = trip('rohan', { fromPlaceId: 'kanpur-central', toPlaceId: 'iitk-gate' })
    const ishaan = trip('ishaan', { fromPlaceId: 'kanpur-central', toPlaceId: 'rawatpur' })
    const r = evaluateTrip(rohan, ishaan, ctx([rohan, ishaan]))
    expect(r.ok && r.match.dropOrder).toEqual(['rawatpur', 'iitk-gate'])
  })
  it('Arjun picking up from Kalyanpur cannot share with Aman picking up at the campus gate', () => {
    const aman = trip('aman')
    const arjun = trip('arjun', { fromPlaceId: 'kalyanpur' })
    expect(evaluateTrip(aman, arjun, ctx([aman, arjun]))).toEqual({ ok: false, reason: 'pickup' })
  })
  it('Return trip: Rohan (Central → campus) and Arjun (Central → Lucknow Airport) go opposite ways', () => {
    const rohan = trip('rohan', { fromPlaceId: 'kanpur-central', toPlaceId: 'iitk-gate' })
    const arjun = trip('arjun', { fromPlaceId: 'kanpur-central', toPlaceId: 'lucknow-airport' })
    expect(evaluateTrip(rohan, arjun, ctx([rohan, arjun]))).toEqual({ ok: false, reason: 'route' })
  })
})

describe('Group size and vehicle', () => {
  it('Aman (2 people) and Rohan (3 people) need a big cab, with 1 seat left', () => {
    const aman = trip('aman', { groupSize: 2 })
    const rohan = trip('rohan', { groupSize: 3 })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(vehicleText(r.match.vehicleNeeded)).toBe('Needs a big cab')
    expect(r.match.seatsLeftAfter).toBe(1)
  })
  it('Edge case: Aman (2) and Rohan (2), cab only, fill the cab exactly: 0 seats left', () => {
    const aman = trip('aman', { groupSize: 2, vehiclePrefs: ['cab'] })
    const rohan = trip('rohan', { groupSize: 2, vehiclePrefs: ['cab'] })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan]))
    expect(r.ok && [r.match.vehicleNeeded, r.match.seatsLeftAfter]).toEqual(['cab', 0])
  })
  it('Ishaan (3, autos only) and Arjun (1, autos only) do not fit one auto, so no match', () => {
    const ishaan = trip('ishaan', { groupSize: 3, vehiclePrefs: ['auto'] })
    const arjun = trip('arjun', { vehiclePrefs: ['auto'] })
    expect(evaluateTrip(ishaan, arjun, ctx([ishaan, arjun]))).toEqual({ ok: false, reason: 'vehicle' })
  })
  it('Edge case: a group of 7 that only allows autos and cabs never matches anyone', () => {
    const big = trip('ishaan', { groupSize: 7, vehiclePrefs: ['auto', 'cab'] })
    const arjun = trip('arjun')
    expect(findMatches(big, ctx([big, arjun]))).toEqual([])
  })
})

describe('Hard filters', () => {
  it('Edge case: Aman never matches his own other trip', () => {
    const a1 = trip('aman')
    const a2 = trip('aman', { windowStart: at('17:30') })
    expect(evaluateTrip(a1, a2, ctx([a1, a2]))).toEqual({ ok: false, reason: 'self' })
  })
  it('Cancelled and full trips are hidden', () => {
    const aman = trip('aman')
    const cancelled = trip('rohan', { status: 'cancelled' })
    const full = trip('arjun', { status: 'full' })
    expect(findMatches(aman, ctx([aman, cancelled, full]))).toEqual([])
  })
  it('A trip whose latest time has already passed is hidden', () => {
    const aman = trip('aman', { windowStart: at('08:00', 10), windowEnd: at('12:00', 10) })
    const old = trip('rohan', { windowStart: at('07:00', 10), windowEnd: at('08:30', 10) })
    expect(evaluateTrip(aman, old, ctx([aman, old]))).toEqual({ ok: false, reason: 'expired' })
  })

  describe('Same-gender only, from either side', () => {
    it('Priya (same-gender only) does not see Aman', () => {
      const priya = trip('priya', { sameGenderOnly: true })
      const aman = trip('aman')
      expect(evaluateTrip(priya, aman, ctx([priya, aman]))).toEqual({ ok: false, reason: 'gender' })
    })
    it("Aman doesn't see Priya's same-gender-only trip either", () => {
      const priya = trip('priya', { sameGenderOnly: true })
      const aman = trip('aman')
      expect(evaluateTrip(aman, priya, ctx([priya, aman]))).toEqual({ ok: false, reason: 'gender' })
    })
    it('Priya (same-gender only) and Sneha match', () => {
      const priya = trip('priya', { sameGenderOnly: true })
      const sneha = trip('sneha')
      expect(evaluateTrip(priya, sneha, ctx([priya, sneha])).ok).toBe(true)
    })
    it("Kabir, who hasn't set a gender, never matches a same-gender-only trip", () => {
      const kabir = trip('kabir')
      const priya = trip('priya', { sameGenderOnly: true })
      expect(evaluateTrip(kabir, priya, ctx([kabir, priya]))).toEqual({ ok: false, reason: 'gender' })
    })
    it('Without anyone asking for it, gender plays no part: Priya and Aman match', () => {
      const priya = trip('priya')
      const aman = trip('aman')
      expect(evaluateTrip(priya, aman, ctx([priya, aman])).ok).toBe(true)
    })
  })
})

describe('Joining an existing ride', () => {
  // Rohan (2 people) and Sneha (1) already share a cab at 5:30 PM: 1 seat left.
  const rohan = trip('rohan', { id: 'rohan-trip', groupSize: 2, vehiclePrefs: ['cab', 'bigCab'] })
  const sneha = trip('sneha', { id: 'sneha-trip', vehiclePrefs: ['cab', 'bigCab'] })
  const theRide = ride('ride-1', [rohan, sneha])

  it('Aman (5–6 PM) can join as a Perfect match and the cab becomes full', () => {
    const aman = trip('aman')
    const r = evaluateRide(aman, theRide, ctx([rohan, sneha, aman], [theRide]))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.match.kind).toBe('perfect')
    expect(r.match.meetingTime).toBe(theRide.meetingTime)
    expect([r.match.vehicleNeeded, r.match.seatsLeftAfter, r.match.totalPeopleAfter]).toEqual(['cab', 0, 4])
  })
  it('Aman (6–6:30 PM, can leave 30 min early) can make the 5:30 PM ride: "You\'d leave 30 min earlier"', () => {
    const aman = trip('aman', { windowStart: at('18:00'), windowEnd: at('18:30'), flexEarlierMin: 30 })
    const r = evaluateRide(aman, theRide, ctx([rohan, sneha, aman], [theRide]))
    expect(r.ok && r.match.kind).toBe('flexible')
    if (r.ok) expect(compromiseText(r.match)).toBe("You'd leave 30 min earlier")
  })
  it('With only 15 min of flex he cannot make 5:30 PM, and the ride does not move for him', () => {
    const aman = trip('aman', { windowStart: at('18:00'), windowEnd: at('18:30'), flexEarlierMin: 15 })
    expect(evaluateRide(aman, theRide, ctx([rohan, sneha, aman], [theRide]))).toEqual({ ok: false, reason: 'time' })
  })
  it('Aman with a friend (2 people) cannot join: the cab has 1 seat and the vehicle never changes', () => {
    const aman = trip('aman', { groupSize: 2 })
    expect(evaluateRide(aman, theRide, ctx([rohan, sneha, aman], [theRide]))).toEqual({ ok: false, reason: 'vehicle' })
  })
  it('Arjun, who only rides autos, cannot join a cab ride', () => {
    const arjun = trip('arjun', { vehiclePrefs: ['auto'] })
    expect(evaluateRide(arjun, theRide, ctx([rohan, sneha, arjun], [theRide]))).toEqual({ ok: false, reason: 'vehicle' })
  })
  it('Meera going to Z Square can join the Central ride: she is dropped first', () => {
    const meera = trip('meera', { toPlaceId: 'z-square' })
    const r = evaluateRide(meera, theRide, ctx([rohan, sneha, meera], [theRide]))
    expect(r.ok && routeText(r.match.dropOrder, meera.toPlaceId, PLACES_BY_ID)).toBe('Drops you at Z Square first, then goes on to Central')
  })
  it("Rohan and Sneha's trips are hidden from search on their own; the ride is shown instead", () => {
    const aman = trip('aman')
    expect(names(findMatches(aman, ctx([rohan, sneha, aman], [theRide])))).toEqual(['ride-1'])
  })
  it('Sneha never sees her own ride as something to join', () => {
    const snehaOther = trip('sneha', { windowStart: at('17:15') })
    expect(evaluateRide(snehaOther, theRide, ctx([rohan, sneha, snehaOther], [theRide]))).toEqual({ ok: false, reason: 'self' })
  })
  it('Priya (same-gender only) does not see a ride that has men in it', () => {
    const priya = trip('priya', { sameGenderOnly: true })
    expect(evaluateRide(priya, theRide, ctx([rohan, sneha, priya], [theRide]))).toEqual({ ok: false, reason: 'gender' })
  })
  it('Once my trip is in a ride, I get no further matches (merging rides is out of scope)', () => {
    expect(findMatches(rohan, ctx([rohan, sneha, trip('aman')], [theRide]))).toEqual([])
  })
})

describe('Ranking: perfect → less total adjustment → same destination → fewer stops → earlier time', () => {
  it('Orders four candidates for Aman (5–6 PM, flexible 1 h each way) correctly', () => {
    const aman = trip('aman', { flexEarlierMin: 60, flexLaterMin: 60 })
    const perfectSameDest = trip('rohan', { id: 'A-perfect-same-dest', windowStart: at('17:45'), windowEnd: at('18:30') })
    const perfectOnTheWay = trip('meera', { id: 'B-perfect-zsquare', toPlaceId: 'z-square', windowStart: at('17:00'), windowEnd: at('17:30') })
    const flex20 = trip('arjun', { id: 'C-flex-20min', windowStart: at('18:20'), windowEnd: at('19:00') })
    const flex50 = trip('ishaan', { id: 'D-flex-50min', windowStart: at('15:30'), windowEnd: at('16:10') })
    const all = [aman, flex50, flex20, perfectOnTheWay, perfectSameDest]
    expect(names(findMatches(aman, ctx(all)))).toEqual(['A-perfect-same-dest', 'B-perfect-zsquare', 'C-flex-20min', 'D-flex-50min'])
  })
  it('Two otherwise equal matches are ordered by the earlier time', () => {
    const aman = trip('aman', { windowStart: at('16:00'), windowEnd: at('19:00') })
    const later = trip('rohan', { id: 'later', windowStart: at('18:00'), windowEnd: at('18:30') })
    const earlier = trip('arjun', { id: 'earlier', windowStart: at('16:30'), windowEnd: at('17:00') })
    expect(names(findMatches(aman, ctx([aman, later, earlier])))).toEqual(['earlier', 'later'])
  })
})

describe('Searching without posting', () => {
  const search = searchSpec({ userId: 'kabir', fromPlaceId: 'iitk-gate', toPlaceId: 'kanpur-central', dateYmd: '2026-12-12', groupSize: 1 })

  it('Searching "Kanpur Central, 12 Dec" shows every trip that day as Perfect', () => {
    const morning = trip('aman', { id: 'morning', windowStart: at('08:00'), windowEnd: at('09:00') })
    const evening = trip('rohan', { id: 'evening' })
    const ms = findMatches(search, ctx([morning, evening]))
    expect(names(ms)).toEqual(['morning', 'evening'])
    expect(ms.every((m) => m.kind === 'perfect')).toBe(true)
  })
  it('Meera on 13 Dec at 9 AM, who can leave a day early, appears as Flexible: "They\'d leave 9 h earlier"', () => {
    const meera = trip('meera', { windowStart: at('09:00', 13), windowEnd: at('10:00', 13), flexEarlierMin: 1440 })
    const ms = findMatches(search, ctx([meera]))
    expect(ms).toHaveLength(1)
    expect(ms[0]!.kind).toBe('flexible')
    expect(compromiseText(ms[0]!)).toBe("They'd leave 9 h earlier")
  })
  it('A trip on 14 Dec with no flex does not appear', () => {
    expect(findMatches(search, ctx([trip('rohan', { windowStart: at('17:00', 14), windowEnd: at('18:00', 14) })]))).toEqual([])
  })
  it("The searcher's own trips never appear", () => {
    expect(findMatches(search, ctx([trip('kabir')]))).toEqual([])
  })
})
