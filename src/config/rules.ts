/** Matching thresholds (CLAUDE.md §6). One place to tune them. */

/** All pickups in a shared ride must be within this distance of each other. */
export const PICKUP_RADIUS_KM = 2
/** Two drops this close count as the same destination. */
export const SAME_DESTINATION_KM = 2
/** "On the way": the extra distance must be at most this share of the direct distance... */
export const MAX_DETOUR_RATIO = 0.25
/** ...and at most this many km. */
export const MAX_DETOUR_KM = 8

export const MAX_FLEX_MIN = 1440
export const FLEX_PRESETS_MIN = [0, 15, 30, 60, 180, 1440] as const

export const MIN_GROUP = 1
export const MAX_GROUP = 8

/** Floating-point tolerance so "exactly 2 km" counts as within 2 km. */
export const EPSILON = 1e-9
