import { describe, expect, it } from 'vitest'
import { buildSeed } from './seed'
import { matchContext } from './repository'
import { findMatches, rideMembers } from '../lib/matching'
import { validateTrip } from '../lib/validation'
import { routeCompatible } from '../lib/route'
import { capacityOf } from '../lib/capacity'
import { contains, toMin, widenedSpan } from '../lib/time'
import { PLACES_BY_ID } from '../config/places'

// Seeded at 10 Dec 2026, 9:00 AM IST.
const NOW = new Date('2026-12-10T09:00:00+05:30')
const db = buildSeed(NOW)
const ctx = matchContext(db, NOW)

describe('Demo data', () => {
  it('Has 12 personas, every one with an obviously fake +91 90000 000xx WhatsApp number', () => {
    expect(db.users).toHaveLength(12)
    for (const u of db.users) expect(u.whatsapp).toMatch(/^\+91 90000 000\d\d$/)
    expect(new Set(db.users.map((u) => u.whatsapp)).size).toBe(12)
  })
  it('Every persona signs in with an @iitk.ac.in email', () => {
    for (const u of db.users) expect(u.email).toMatch(/@iitk\.ac\.in$/)
  })
  it('Has about 30 trips, all valid by the Post-a-trip form rules', () => {
    expect(db.trips.length).toBeGreaterThanOrEqual(28)
    for (const t of db.trips) {
      expect(validateTrip(t, db.users.find((u) => u.id === t.userId)), t.id).toEqual({})
      expect(PLACES_BY_ID[t.fromPlaceId] && PLACES_BY_ID[t.toPlaceId], t.id).toBeTruthy()
    }
  })
  it('Every trip is between today and 10 days from now', () => {
    for (const t of db.trips) {
      const days = (Date.parse(t.windowStart) - NOW.getTime()) / 86_400_000
      expect(days, t.id).toBeGreaterThan(-1)
      expect(days, t.id).toBeLessThan(10)
    }
  })
  it('Has a mix of group sizes (1 to 4)', () => {
    expect(new Set(db.trips.map((t) => t.groupSize))).toEqual(new Set([1, 2, 3, 4]))
  })
  it('Has 2 rides that are partly filled, each obeying the route, time and vehicle rules', () => {
    expect(db.rides).toHaveLength(2)
    for (const ride of db.rides) {
      const members = rideMembers(ride, db.trips)
      expect(routeCompatible(members).compatible, ride.id).toBe(true)
      expect(members.reduce((s, t) => s + t.groupSize, 0)).toBe(ride.totalPeople)
      expect(ride.totalPeople).toBeLessThan(capacityOf(ride.vehicle))
      for (const t of members) {
        expect(t.vehiclePrefs).toContain(ride.vehicle)
        expect(contains(widenedSpan(t), toMin(ride.meetingTime))).toBe(true)
      }
    }
  })
  it('Shows several "different destination, same route" matches', () => {
    const onRoute = db.trips.filter((t) => findMatches(t, ctx).some((m) => !m.sameDestination))
    expect(onRoute.length).toBeGreaterThanOrEqual(4)
  })
  it('Aman (the default demo persona) has trips with matches to look at', () => {
    const aman = db.trips.filter((t) => t.userId === 'aman')
    expect(aman.some((t) => findMatches(t, ctx).length > 0)).toBe(true)
  })
  it('Kabir can join the Lucknow Airport ride that already has people in it', () => {
    const kabir = db.trips.find((t) => t.id === 't17')!
    expect(findMatches(kabir, ctx).some((m) => m.target.type === 'ride')).toBe(true)
  })
})
