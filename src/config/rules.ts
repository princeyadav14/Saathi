/** Matching settings (CLAUDE.md §6). One place to tune them. */

export const MAX_FLEX_MIN = 1440
export const FLEX_PRESETS_MIN = [0, 15, 30, 60, 180, 1440] as const

/** A meeting time is at least this many minutes from now (nobody can make a cab in 1 minute). */
export const MIN_LEAD_MIN = 15
/** Meeting times are rounded to this step, so "9:24 PM" never appears. */
export const TIME_STEP_MIN = 5
/** A trip whose leave window ends within this many minutes gets a "Leaving soon" label. */
export const LEAVING_SOON_MIN = 60

export const MIN_GROUP = 1
export const MAX_GROUP = 8
