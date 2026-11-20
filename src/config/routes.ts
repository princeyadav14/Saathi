/**
 * Fixed routes: ordered place IDs (see places.ts) along a road people actually take.
 * Two trips with different destinations can share only if both drops lie on the same route
 * after the shared pickup. Read in reverse for return trips. Edit or add routes here.
 *
 * Places on no route (airports, Lucknow, Rave Moti) only match the exact same destination.
 */
export interface Route {
  id: string
  name: string
  stops: string[]
}

export const ROUTES: Route[] = [
  {
    id: 'city',
    name: 'Campus to city',
    stops: ['iitk-gate', 'kalyanpur', 'rawatpur', 'swaroop-nagar', 'moti-jheel', 'z-square', 'kanpur-central', 'anwarganj'],
  },
]
