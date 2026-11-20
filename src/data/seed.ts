import type { Purpose, Ride, RideRequest, Trip, User, VehicleType } from './types'
import type { DbState } from './repository'
import { bestMeetingTime, fromMin } from '../lib/time'
import { planVehicle } from '../lib/capacity'

/**
 * Demo data. Dates are relative to the moment of seeding so the demo never goes stale.
 * All WhatsApp numbers are deliberately fake (+91 90000 000xx).
 */

const person = (n: number, id: string, name: string, hall: string, gender?: User['gender']): User => ({
  id,
  email: `${id}@iitk.ac.in`,
  name,
  hall,
  ...(gender ? { gender } : {}),
  whatsapp: `+91 90000 000${String(n).padStart(2, '0')}`,
})

export const SEED_USERS: User[] = [
  person(1, 'aman', 'Aman Verma', 'Hall 3', 'male'),
  person(2, 'rohan', 'Rohan Gupta', 'Hall 5', 'male'),
  person(3, 'priya', 'Priya Sharma', 'Hall 4', 'female'),
  person(4, 'sneha', 'Sneha Iyer', 'Hall 4', 'female'),
  person(5, 'kabir', 'Kabir Singh', 'Hall 1'),
  person(6, 'meera', 'Meera Nair', 'Hall 6', 'female'),
  person(7, 'ishaan', 'Ishaan Reddy', 'Hall 2', 'male'),
  person(8, 'arjun', 'Arjun Mehta', 'Hall 7', 'male'),
  person(9, 'ananya', 'Ananya Das', 'Hall 6', 'female'),
  person(10, 'vikram', 'Vikram Yadav', 'Hall 10', 'male'),
  person(11, 'tanvi', 'Tanvi Joshi', 'Hall 12', 'female'),
  person(12, 'dev', 'Dev Patel', 'Hall 9', 'male'),
]

const ANY: VehicleType[] = ['auto', 'cab', 'bigCab', 'bigAuto']

type Row = [
  id: string,
  user: string,
  from: string,
  to: string,
  day: number,
  start: string,
  end: string,
  flexEarlier: number,
  flexLater: number,
  group: number,
  prefs: VehicleType[],
  purpose?: Purpose,
  ref?: string,
  sameGenderOnly?: boolean,
]

/* prettier-ignore */
const ROWS: Row[] = [
  // Today evening
  ['t01', 'vikram', 'iitk-gate', 'kanpur-central', 0, '20:00', '21:30', 30, 30, 2, ['cab', 'bigCab']],
  ['t02', 'kabir', 'iitk-gate', 'anwarganj', 0, '21:00', '22:00', 30, 30, 1, ANY],
  // Tomorrow: ride R1 (Rohan + Sneha, cab, 1 seat left) and others to Central
  ['t03', 'rohan', 'iitk-gate', 'kanpur-central', 1, '17:00', '18:00', 0, 30, 2, ['cab', 'bigCab'], 'train', '12452'],
  ['t04', 'sneha', 'iitk-gate', 'kanpur-central', 1, '17:15', '18:00', 15, 15, 1, ['cab']],
  ['t05', 'priya', 'iitk-gate', 'kanpur-central', 1, '17:00', '18:30', 30, 0, 1, ['auto', 'cab'], 'train', '12034', true],
  ['t06', 'kabir', 'iitk-gate', 'kanpur-central', 1, '09:00', '10:00', 30, 30, 1, ANY],
  ['t07', 'ananya', 'iitk-gate', 'kalyanpur', 1, '11:00', '12:00', 30, 30, 1, ['auto', 'cab']],
  // Day 2: the on-route cluster (Rawatpur, Z Square, Central, Anwarganj)
  ['t08', 'aman', 'iitk-gate', 'kanpur-central', 2, '17:00', '18:00', 60, 0, 1, ['auto', 'cab'], 'train', '12004'],
  ['t09', 'meera', 'iitk-gate', 'z-square', 2, '17:30', '18:30', 30, 30, 2, ['auto', 'cab', 'bigCab'], 'outing'],
  ['t10', 'dev', 'iitk-gate', 'rawatpur', 2, '16:30', '17:15', 15, 30, 1, ['auto', 'cab']],
  ['t11', 'ananya', 'iitk-gate', 'anwarganj', 2, '18:00', '19:00', 60, 0, 1, ['cab', 'bigCab'], 'train', '15004'],
  ['t12', 'ishaan', 'iitk-gate', 'kanpur-central', 2, '16:00', '16:45', 0, 30, 2, ['cab']],
  // Day 3: ride R2 (Vikram + Tanvi, big cab, 2 seats left) to Lucknow Airport; on-route pair
  ['t13', 'vikram', 'iitk-gate', 'lucknow-airport', 3, '05:00', '06:30', 30, 0, 3, ['bigCab', 'bigAuto'], 'flight', '6E 2112'],
  ['t14', 'tanvi', 'iitk-gate', 'lucknow-airport', 3, '05:30', '06:30', 60, 0, 1, ['cab', 'bigCab'], 'flight', 'AI 412'],
  ['t15', 'dev', 'iitk-gate', 'swaroop-nagar', 3, '18:00', '19:00', 30, 30, 1, ['auto', 'cab']],
  ['t16', 'meera', 'iitk-gate', 'kanpur-central', 3, '18:30', '19:30', 30, 0, 1, ANY, 'train', '12226'],
  ['t17', 'kabir', 'iitk-gate', 'lucknow-airport', 3, '04:30', '05:30', 0, 30, 1, ['cab', 'bigCab']],
  // Day 4: Kanpur Airport pair, a different-pickup trip
  ['t18', 'arjun', 'iitk-gate', 'kanpur-airport', 4, '10:00', '11:00', 60, 0, 1, ['cab'], 'flight', 'SG 2961'],
  ['t19', 'dev', 'iitk-gate', 'kanpur-airport', 4, '10:30', '11:30', 30, 0, 2, ['cab', 'bigCab'], 'flight', 'SG 2961'],
  ['t20', 'tanvi', 'kalyanpur', 'kanpur-central', 4, '15:00', '16:00', 30, 30, 1, ['auto', 'cab']],
  // Day 5: return trips from Central
  ['t21', 'meera', 'kanpur-central', 'iitk-gate', 5, '20:00', '21:00', 30, 30, 1, ANY, 'train'],
  ['t22', 'kabir', 'kanpur-central', 'rawatpur', 5, '20:30', '21:30', 30, 30, 1, ANY],
  // Day 6: weekend outings
  ['t23', 'ananya', 'iitk-gate', 'rave-moti', 6, '18:00', '20:00', 0, 60, 3, ['cab', 'bigCab'], 'outing'],
  ['t24', 'tanvi', 'iitk-gate', 'rave-moti', 6, '19:00', '20:00', 30, 30, 2, ['cab', 'bigCab'], 'outing'],
  ['t25', 'ishaan', 'iitk-gate', 'z-square', 6, '17:00', '18:00', 30, 30, 4, ['bigCab', 'bigAuto'], 'outing'],
  ['t26', 'vikram', 'iitk-gate', 'moti-jheel', 6, '17:30', '18:30', 0, 30, 1, ANY],
  // Day 7: early trains to Lucknow
  ['t27', 'rohan', 'iitk-gate', 'charbagh', 7, '07:00', '08:00', 60, 0, 1, ['cab'], 'train', '12003'],
  ['t28', 'priya', 'iitk-gate', 'charbagh', 7, '06:30', '07:30', 30, 0, 1, ['cab'], 'train', '12003', true],
  ['t29', 'sneha', 'iitk-gate', 'charbagh', 7, '07:00', '07:30', 30, 0, 1, ['auto', 'cab'], 'train', '12003'],
  // Days 8–9: a flight a day apart (1-day flex), and late-break trips
  ['t30', 'aman', 'iitk-gate', 'lucknow-airport', 8, '10:00', '13:00', 120, 0, 1, ['cab', 'bigCab'], 'flight', '6E 6142'],
  ['t31', 'arjun', 'iitk-gate', 'lucknow-airport', 9, '08:00', '09:00', 1440, 0, 1, ['cab', 'bigCab'], 'flight', 'AI 1820'],
  ['t32', 'rohan', 'iitk-gate', 'z-square', 9, '15:30', '16:30', 30, 30, 3, ['bigCab', 'bigAuto'], 'outing'],
  ['t33', 'ishaan', 'iitk-gate', 'kanpur-central', 9, '16:00', '17:00', 0, 0, 1, ['cab'], 'train', '12452'],
]

function localAt(now: Date, dayOffset: number, hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number) as [number, number]
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, h, m).toISOString()
}

export function buildSeed(now: Date): DbState {
  const created = new Date(now.getTime() - 6 * 3_600_000).toISOString()
  const trips: Trip[] = ROWS.map(([id, userId, from, to, day, start, end, fe, fl, group, prefs, purpose, ref, sg]) => ({
    id,
    userId,
    fromPlaceId: from,
    toPlaceId: to,
    windowStart: localAt(now, day, start),
    windowEnd: localAt(now, day, end),
    flexEarlierMin: fe,
    flexLaterMin: fl,
    groupSize: group,
    vehiclePrefs: prefs,
    ...(purpose ? { purpose } : {}),
    ...(ref ? { trainOrFlightNo: ref } : {}),
    sameGenderOnly: sg ?? false,
    status: 'open',
    createdAt: created,
  }))
  const byId = (id: string) => trips.find((t) => t.id === id)!

  /** A ride formed by accepting `joiner`'s request to `host`, at the best meeting time. */
  const formRide = (rideId: string, hostId: string, joinerId: string) => {
    const host = byId(hostId)
    const joiner = byId(joinerId)
    const meeting = bestMeetingTime(host, joiner)!
    const total = host.groupSize + joiner.groupSize
    const ride: Ride = {
      id: rideId,
      tripIds: [host.id, joiner.id],
      hostTripId: host.id,
      vehicle: planVehicle(total, [host.vehiclePrefs, joiner.vehiclePrefs])!.vehicle,
      meetingTime: fromMin(meeting.time),
      totalPeople: total,
    }
    const request: RideRequest = {
      id: `req-${rideId}`,
      fromTripId: joiner.id,
      toTripId: host.id,
      proposedTime: ride.meetingTime,
      status: 'accepted',
      createdAt: created,
    }
    return { ride, request }
  }

  const pending = (id: string, fromId: string, toId: string): RideRequest => ({
    id,
    fromTripId: fromId,
    toTripId: toId,
    proposedTime: fromMin(bestMeetingTime(byId(fromId), byId(toId))!.time),
    status: 'pending',
    createdAt: created,
  })

  const r1 = formRide('ride-1', 't03', 't04') // Rohan (2) + Sneha (1): cab, 1 seat left
  const r2 = formRide('ride-2', 't13', 't14') // Vikram (3) + Tanvi (1): big cab, 2 seats left

  return {
    version: 1,
    seededAt: now.toISOString(),
    users: SEED_USERS,
    trips,
    rides: [r1.ride, r2.ride],
    requests: [
      r1.request,
      r2.request,
      pending('req-ishaan-aman', 't12', 't08'), // Aman has an incoming request
      pending('req-aman-meera', 't08', 't09'), // ...and an outgoing one
      pending('req-dev-meera', 't15', 't16'), // on-route request: Swaroop Nagar → Central
    ],
  }
}
