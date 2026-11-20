/** Domain types (CLAUDE.md §5, plus the User entity agreed in plan default #1). */

export type PlaceType = 'campus' | 'station' | 'airport' | 'city'

export interface Place {
  id: string
  name: string
  shortName: string
  lat: number
  lng: number
  type: PlaceType
}

export type VehicleType = 'auto' | 'cab' | 'bigCab' | 'bigAuto'

export type Gender = 'female' | 'male' | 'other'

export interface User {
  id: string
  email: string
  name: string
  hall: string
  gender?: Gender
  /** Revealed to the other side only after a request is accepted. */
  whatsapp: string
}

export type Purpose = 'train' | 'flight' | 'outing' | 'other'

export type TripStatus = 'open' | 'full' | 'cancelled'

export interface Trip {
  id: string
  userId: string
  fromPlaceId: string
  toPlaceId: string
  /** Preferred span. ISO datetimes; windowEnd may be on the next day. */
  windowStart: string
  windowEnd: string
  /** How far the group can bend, in minutes, each side separately (0..1440). */
  flexEarlierMin: number
  flexLaterMin: number
  /** How many people are already travelling together (1..8). */
  groupSize: number
  /** Vehicle types this group is okay riding in (at least one). */
  vehiclePrefs: VehicleType[]
  purpose?: Purpose
  trainOrFlightNo?: string
  sameGenderOnly: boolean
  status: TripStatus
  createdAt: string
}

/** Formed when a request is accepted; keeps accepting people until the vehicle is full. */
export interface Ride {
  id: string
  tripIds: string[]
  /** The trip that accepted the first request; it accepts later join requests. */
  hostTripId: string
  vehicle: VehicleType
  meetingTime: string
  totalPeople: number
}

export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn'

/** Named RideRequest to avoid clashing with the DOM's Request type. */
export interface RideRequest {
  id: string
  fromTripId: string
  toTripId?: string
  rideId?: string
  proposedTime: string
  status: RequestStatus
  /** Shown when the system declines or withdraws a request automatically. */
  reason?: string
  createdAt: string
}
