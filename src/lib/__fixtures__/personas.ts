import type { Ride, Trip, User } from '../../data/types'
import { PLACES_BY_ID } from '../../config/places'
import type { MatchContext } from '../matching'

/**
 * Named personas for the test scenarios (these tests double as the evals deliverable).
 * WhatsApp numbers are deliberately fake.
 */
export const USERS: Record<string, User> = {
  aman: { id: 'aman', email: 'aman@iitk.ac.in', name: 'Aman Verma', hall: 'Hall 3', gender: 'male', whatsapp: '+91 90000 00001' },
  rohan: { id: 'rohan', email: 'rohan@iitk.ac.in', name: 'Rohan Gupta', hall: 'Hall 5', gender: 'male', whatsapp: '+91 90000 00002' },
  priya: { id: 'priya', email: 'priya@iitk.ac.in', name: 'Priya Sharma', hall: 'Hall 4', gender: 'female', whatsapp: '+91 90000 00003' },
  sneha: { id: 'sneha', email: 'sneha@iitk.ac.in', name: 'Sneha Iyer', hall: 'Hall 4', gender: 'female', whatsapp: '+91 90000 00004' },
  kabir: { id: 'kabir', email: 'kabir@iitk.ac.in', name: 'Kabir Singh', hall: 'Hall 1', whatsapp: '+91 90000 00005' },
  meera: { id: 'meera', email: 'meera@iitk.ac.in', name: 'Meera Nair', hall: 'Hall 6', gender: 'female', whatsapp: '+91 90000 00006' },
  ishaan: { id: 'ishaan', email: 'ishaan@iitk.ac.in', name: 'Ishaan Reddy', hall: 'Hall 2', gender: 'male', whatsapp: '+91 90000 00007' },
  arjun: { id: 'arjun', email: 'arjun@iitk.ac.in', name: 'Arjun Mehta', hall: 'Hall 7', gender: 'male', whatsapp: '+91 90000 00008' },
}

/** "Now" in every scenario: 10 Dec 2026, 9:00 AM IST. Most trips are on 12 Dec. */
export const NOW = new Date('2026-12-10T09:00:00+05:30')

/** ISO time in IST: at('17:30') → 12 Dec 5:30 PM; at('09:00', 13) → 13 Dec 9:00 AM. */
export function at(hhmm: string, day = 12): string {
  return `2026-12-${String(day).padStart(2, '0')}T${hhmm}:00+05:30`
}

let seq = 0
export function trip(userId: string, overrides: Partial<Trip> = {}): Trip {
  seq += 1
  return {
    id: overrides.id ?? `${userId}-${seq}`,
    userId,
    fromPlaceId: 'iitk-gate',
    toPlaceId: 'kanpur-central',
    windowStart: at('17:00'),
    windowEnd: at('18:00'),
    flexEarlierMin: 0,
    flexLaterMin: 0,
    groupSize: 1,
    vehiclePrefs: ['auto', 'cab', 'bigCab', 'bigAuto'],
    sameGenderOnly: false,
    status: 'open',
    createdAt: '2026-12-09T10:00:00+05:30',
    ...overrides,
  }
}

export function ride(id: string, members: Trip[], overrides: Partial<Ride> = {}): Ride {
  return {
    id,
    tripIds: members.map((t) => t.id),
    hostTripId: members[0]!.id,
    vehicle: 'cab',
    meetingTime: at('17:30'),
    totalPeople: members.reduce((s, t) => s + t.groupSize, 0),
    ...overrides,
  }
}

export function ctx(trips: Trip[], rides: Ride[] = [], now = NOW): MatchContext {
  return { places: PLACES_BY_ID, users: USERS, trips, rides, now }
}
