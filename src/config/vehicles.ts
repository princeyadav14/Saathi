import type { VehicleType } from '../data/types'

/** Vehicle types and default capacities (CLAUDE.md §4/§5). Edit here. */
export const VEHICLES: Record<VehicleType, { label: string; article: 'a' | 'an'; capacity: number }> = {
  auto: { label: 'auto', article: 'an', capacity: 3 },
  cab: { label: 'cab', article: 'a', capacity: 4 },
  bigCab: { label: 'big cab', article: 'a', capacity: 6 },
  bigAuto: { label: 'big auto', article: 'a', capacity: 8 },
}

export const ALL_VEHICLES = Object.keys(VEHICLES) as VehicleType[]

/** Smallest first; when several vehicles fit, the smallest is chosen. */
export const VEHICLES_BY_SIZE: VehicleType[] = [...ALL_VEHICLES].sort(
  (a, b) => VEHICLES[a].capacity - VEHICLES[b].capacity,
)
