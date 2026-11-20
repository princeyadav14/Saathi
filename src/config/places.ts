import type { Place } from '../data/types'

/**
 * The fixed list of places for the prototype (open map search is a future feature).
 * Edit freely. Coordinates are approximate.
 */
export const PLACES: Place[] = [
  // approx, verify on maps
  { id: 'iitk-gate', name: 'IIT Kanpur main gate', shortName: 'IITK', lat: 26.5035, lng: 80.233, type: 'campus' },
  // approx, verify on maps
  { id: 'kalyanpur', name: 'Kalyanpur', shortName: 'Kalyanpur', lat: 26.488, lng: 80.2745, type: 'city' },
  // approx, verify on maps
  { id: 'rawatpur', name: 'Rawatpur', shortName: 'Rawatpur', lat: 26.484, lng: 80.301, type: 'city' },
  // approx, verify on maps
  { id: 'z-square', name: 'Z Square Mall', shortName: 'Z Square', lat: 26.4703, lng: 80.3437, type: 'city' },
  // approx, verify on maps
  { id: 'kanpur-central', name: 'Kanpur Central', shortName: 'Central', lat: 26.4537, lng: 80.3519, type: 'station' },
  // approx, verify on maps
  { id: 'anwarganj', name: 'Kanpur Anwarganj', shortName: 'Anwarganj', lat: 26.466, lng: 80.333, type: 'station' },
  // approx, verify on maps
  { id: 'kanpur-airport', name: 'Kanpur Airport (Chakeri)', shortName: 'KNU Airport', lat: 26.404, lng: 80.412, type: 'airport' },
  // approx, verify on maps
  { id: 'lucknow-airport', name: 'Lucknow Airport', shortName: 'LKO Airport', lat: 26.7606, lng: 80.8893, type: 'airport' },
  // approx, verify on maps
  { id: 'charbagh', name: 'Lucknow Charbagh', shortName: 'Charbagh', lat: 26.832, lng: 80.922, type: 'station' },
  // approx, verify on maps
  { id: 'swaroop-nagar', name: 'Swaroop Nagar', shortName: 'Swaroop Ngr', lat: 26.4905, lng: 80.3215, type: 'city' },
  // approx, verify on maps
  { id: 'moti-jheel', name: 'Moti Jheel', shortName: 'Moti Jheel', lat: 26.48, lng: 80.329, type: 'city' },
  // approx, verify on maps (location least certain of the list)
  { id: 'rave-moti', name: 'Rave Moti', shortName: 'Rave Moti', lat: 26.437, lng: 80.323, type: 'city' },
]

export const PLACES_BY_ID: Record<string, Place> = Object.fromEntries(PLACES.map((p) => [p.id, p]))

export const CAMPUS_PLACE_ID = 'iitk-gate'
