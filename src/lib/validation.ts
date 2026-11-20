import type { Purpose, User } from '../data/types'
import { MAX_FLEX_MIN } from '../config/rules'
import { groupFitError } from './capacity'
import type { TripSpec } from './matching'

/** Form defaults for the two flexibility controls. */
export const DEFAULT_FLEX_EARLIER_MIN = 30
export const DEFAULT_FLEX_LATER_MIN = 30

/** Leaving late can mean missing a train or flight, so "later" defaults to 0 for those. */
export function defaultFlexLater(purpose?: Purpose): number {
  return purpose === 'train' || purpose === 'flight' ? 0 : DEFAULT_FLEX_LATER_MIN
}

export type TripField = 'places' | 'window' | 'flexEarlierMin' | 'flexLaterMin' | 'groupSize' | 'vehiclePrefs' | 'sameGenderOnly'

/** Field-level errors for the Post a trip form. Empty object = valid. */
export function validateTrip(spec: TripSpec, user?: User): Partial<Record<TripField, string>> {
  const errors: Partial<Record<TripField, string>> = {}

  if (spec.fromPlaceId === spec.toPlaceId) errors.places = 'Pickup and destination must be different'

  const start = Date.parse(spec.windowStart)
  const end = Date.parse(spec.windowEnd)
  if (Number.isNaN(start) || Number.isNaN(end)) errors.window = 'Pick a time span'
  else if (end <= start) errors.window = 'The span must end after it starts'

  const flexOk = (n: number) => Number.isInteger(n) && n >= 0 && n <= MAX_FLEX_MIN
  if (!flexOk(spec.flexEarlierMin)) errors.flexEarlierMin = 'Choose between 0 and 1 day'
  if (!flexOk(spec.flexLaterMin)) errors.flexLaterMin = 'Choose between 0 and 1 day'

  const fit = groupFitError(spec.groupSize, spec.vehiclePrefs)
  if (fit) {
    if (spec.vehiclePrefs.length === 0) errors.vehiclePrefs = fit
    else errors.groupSize = fit
  }

  if (spec.sameGenderOnly && !user?.gender) {
    errors.sameGenderOnly = 'Add your gender to your profile to use same-gender rides'
  }
  return errors
}
