import type { VehicleType } from '../data/types'
import { VEHICLES, VEHICLES_BY_SIZE } from '../config/vehicles'
import { MAX_GROUP, MIN_GROUP } from '../config/rules'

export const capacityOf = (v: VehicleType) => VEHICLES[v].capacity

/** Vehicle types every group accepts, smallest first. */
export function commonVehicles(prefs: VehicleType[][]): VehicleType[] {
  return VEHICLES_BY_SIZE.filter((v) => prefs.every((p) => p.includes(v)))
}

/** Smallest allowed vehicle that seats everyone, or null. */
export function smallestFit(total: number, allowed: VehicleType[]): VehicleType | null {
  return VEHICLES_BY_SIZE.find((v) => allowed.includes(v) && capacityOf(v) >= total) ?? null
}

export interface VehiclePlan {
  vehicle: VehicleType
  seatsLeft: number
}

/** For a new ride: the smallest vehicle every group accepts that seats everyone. Null = none. */
export function planVehicle(total: number, prefs: VehicleType[][]): VehiclePlan | null {
  const v = smallestFit(total, commonVehicles(prefs))
  return v ? { vehicle: v, seatsLeft: capacityOf(v) - total } : null
}

/**
 * For an existing ride: the vehicle is fixed when the ride forms. A newcomer must accept that
 * vehicle and fit in the seats left. Null = can't join.
 */
export function planJoin(vehicle: VehicleType, totalAfter: number, newcomerPrefs: VehicleType[]): VehiclePlan | null {
  if (!newcomerPrefs.includes(vehicle) || capacityOf(vehicle) < totalAfter) return null
  return { vehicle, seatsLeft: capacityOf(vehicle) - totalAfter }
}

/** Form-level check: can this group ride in any vehicle it has allowed? Null = fine. */
export function groupFitError(groupSize: number, prefs: VehicleType[]): string | null {
  if (!Number.isInteger(groupSize) || groupSize < MIN_GROUP || groupSize > MAX_GROUP) {
    return `Group size must be between ${MIN_GROUP} and ${MAX_GROUP}`
  }
  if (prefs.length === 0) return 'Pick at least one vehicle type'
  if (smallestFit(groupSize, prefs)) return null
  const needed = smallestFit(groupSize, VEHICLES_BY_SIZE)
  if (!needed) return `No vehicle seats ${groupSize} people`
  const { article, label } = VEHICLES[needed]
  return `${groupSize} people need ${article} ${label}. Add it to the vehicles you're okay with.`
}
