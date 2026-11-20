import { EPSILON, MAX_DETOUR_KM, MAX_DETOUR_RATIO, PICKUP_RADIUS_KM, SAME_DESTINATION_KM } from '../config/rules'

/**
 * Straight-line (haversine) distances. A stated prototype assumption: real road routing is
 * out of scope, so detours are estimates.
 */
export interface LatLng {
  lat: number
  lng: number
}

export const EARTH_RADIUS_KM = 6371

const rad = (deg: number) => (deg * Math.PI) / 180

export function distanceKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

export const withinKm = (a: LatLng, b: LatLng, km: number) => distanceKm(a, b) <= km + EPSILON

export function centroid(points: LatLng[]): LatLng {
  const n = points.length
  return {
    lat: points.reduce((s, p) => s + p.lat, 0) / n,
    lng: points.reduce((s, p) => s + p.lng, 0) / n,
  }
}

/** Every pair of points is within `km` of each other. */
export function allWithin(points: LatLng[], km: number): boolean {
  return points.every((p, i) => points.slice(i + 1).every((q) => withinKm(p, q, km)))
}

/**
 * Extra distance from dropping everyone in order of distance from the origin, compared with
 * going straight to the farthest drop. For two drops: d(O,X) + d(X,Y) − d(O,Y).
 */
export function detourKm(origin: LatLng, drops: LatLng[]): { detourKm: number; directKm: number } {
  const ordered = [...drops].sort((p, q) => distanceKm(origin, p) - distanceKm(origin, q))
  let chain = 0
  let at = origin
  for (const d of ordered) {
    chain += distanceKm(at, d)
    at = d
  }
  const directKm = distanceKm(origin, at)
  return { detourKm: Math.max(0, chain - directKm), directKm }
}

/** Detour ≤ 25% of the direct distance and ≤ 8 km (both inclusive). */
export function isDetourAcceptable(detour: number, directKm: number): boolean {
  return detour <= MAX_DETOUR_RATIO * directKm + EPSILON && detour <= MAX_DETOUR_KM + EPSILON
}

export type RouteResult =
  | { compatible: true; sameDestination: boolean; detourKm: number }
  | { compatible: false; reason: 'pickup' | 'detour'; detourKm?: number }

/**
 * Can these groups share one vehicle? Pickups must all be within 2 km of each other.
 * Drops all within 2 km of each other = same destination. Otherwise the drop chain must pass
 * the detour test, measured from the centre point of the pickups.
 */
export function routeCompatible(pickups: LatLng[], drops: LatLng[]): RouteResult {
  if (!allWithin(pickups, PICKUP_RADIUS_KM)) return { compatible: false, reason: 'pickup' }
  if (allWithin(drops, SAME_DESTINATION_KM)) return { compatible: true, sameDestination: true, detourKm: 0 }
  const { detourKm: detour, directKm } = detourKm(centroid(pickups), drops)
  if (!isDetourAcceptable(detour, directKm)) return { compatible: false, reason: 'detour', detourKm: detour }
  return { compatible: true, sameDestination: false, detourKm: detour }
}
