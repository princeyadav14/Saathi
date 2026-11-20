import type { DbState, Repository } from './repository'
import { buildSeed } from './seed'

export const STORAGE_KEY = 'saathi:db:v1'
/** Seeded trips are relative to "today"; after this many days the demo data is regenerated. */
export const RESEED_AFTER_DAYS = 3

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** localStorage-backed repository. Storage and clock are injectable for tests. */
export function createLocalRepository(
  storage: KeyValueStore = window.localStorage,
  clock: () => Date = () => new Date(),
): Repository {
  const write = (state: DbState) => storage.setItem(STORAGE_KEY, JSON.stringify(state))

  const fresh = () => {
    const state = buildSeed(clock())
    write(state)
    return state
  }

  return {
    async load() {
      const raw = storage.getItem(STORAGE_KEY)
      if (!raw) return fresh()
      try {
        const state = JSON.parse(raw) as DbState
        if (state.version !== 1) return fresh()
        const ageDays = (clock().getTime() - Date.parse(state.seededAt)) / 86_400_000
        if (!(ageDays <= RESEED_AFTER_DAYS)) return fresh()
        return state
      } catch {
        // Corrupt data: start over rather than crash the demo.
        return fresh()
      }
    },
    async save(state) {
      write(state)
    },
    async reset() {
      storage.removeItem(STORAGE_KEY)
      return fresh()
    },
  }
}
