import { ROUTES, type Route } from '../config/routes'

/**
 * Route compatibility using the fixed routes in config/routes.ts (CLAUDE.md §6).
 * - Everyone must share the same pickup place.
 * - Same destination always matches.
 * - Different destinations match only if every drop lies on one route after the pickup, in the
 *   same direction (a return trip reads the route in reverse). The earlier stop is dropped first.
 */
export type RouteResult =
  | { compatible: true; sameDestination: boolean; dropOrder: string[] }
  | { compatible: false; reason: 'pickup' | 'route' }

export function routeCompatible(
  legs: { fromPlaceId: string; toPlaceId: string }[],
  routes: Route[] = ROUTES,
): RouteResult {
  const from = legs[0]?.fromPlaceId
  if (!from || legs.some((l) => l.fromPlaceId !== from)) return { compatible: false, reason: 'pickup' }

  const drops = [...new Set(legs.map((l) => l.toPlaceId))]
  if (drops.length === 1) return { compatible: true, sameDestination: true, dropOrder: drops }

  for (const route of routes) {
    const start = route.stops.indexOf(from)
    if (start === -1) continue
    const positions = drops.map((d) => route.stops.indexOf(d))
    if (positions.some((p) => p === -1)) continue
    const forward = positions.every((p) => p > start)
    const backward = positions.every((p) => p < start)
    if (!forward && !backward) continue
    const dropOrder = [...drops].sort((a, b) => {
      const diff = route.stops.indexOf(a) - route.stops.indexOf(b)
      return forward ? diff : -diff
    })
    return { compatible: true, sameDestination: false, dropOrder }
  }
  return { compatible: false, reason: 'route' }
}
