import type { Ride, RideRequest, Trip, User } from './types'
import type { MatchContext } from '../lib/matching'
import { PLACES_BY_ID } from '../config/places'

/** Everything the app stores. One object, so a backend can replace it table by table later. */
export interface DbState {
  version: 1
  /** When the demo data was generated; seeds go stale because trip dates are relative. */
  seededAt: string
  users: User[]
  trips: Trip[]
  rides: Ride[]
  requests: RideRequest[]
}

/**
 * Data access boundary. The prototype uses localStorage (localRepository.ts); a Supabase
 * version would implement the same three calls. Async on purpose so the UI already handles
 * loading and error states.
 */
export interface Repository {
  load(): Promise<DbState>
  save(state: DbState): Promise<void>
  /** Throw away everything and regenerate the demo data. */
  reset(): Promise<DbState>
}

export function matchContext(state: DbState, now: Date): MatchContext {
  return {
    places: PLACES_BY_ID,
    users: Object.fromEntries(state.users.map((u) => [u.id, u])),
    trips: state.trips,
    rides: state.rides,
    now,
  }
}
