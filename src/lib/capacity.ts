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
  /** True when joining would switch an existing ride to a different vehicle. */
  changed: boolean
}

/**
 * Picks the vehicle for a set of groups. An existing ride keeps its vehicle if everyone
 * (including the newcomer) accepts it and it still fits; otherwise it switches to the smallest
 * vehicle everyone accepts that fits. Null = no shared vehicle is big enough.
 */
export function planVehicle(total: number, prefs: VehicleType[][], current?: VehicleType): VehiclePlan | null {
  const common = commonVehicles(prefs)
  if (current && common.includes(current) && capacityOf(current) >= total) {
    return { vehicle: current, seatsLeft: capacityOf(current) - total, changed: false }
  }
  const v = smallestFit(total, common)
  if (!v) return null
  return { vehicle: v, seatsLeft: capacityOf(v) - total, changed: current !== undefined && v !== current }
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
