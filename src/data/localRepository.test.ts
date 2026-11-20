import { describe, expect, it } from 'vitest'
import { createLocalRepository, STORAGE_KEY } from './localRepository'

function memoryStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  }
}

describe('Saving data in the browser (localStorage)', () => {
  const day = (n: number) => new Date(Date.UTC(2026, 11, 10 + n, 4))

  it('Seeds demo data on the very first visit', async () => {
    const repo = createLocalRepository(memoryStorage(), () => day(0))
    const s = await repo.load()
    expect(s.users).toHaveLength(12)
    expect(s.rides).toHaveLength(2)
  })
  it('Keeps changes between visits', async () => {
    const store = memoryStorage()
    const repo = createLocalRepository(store, () => day(0))
    const s = await repo.load()
    await repo.save({ ...s, requests: [] })
    expect((await createLocalRepository(store, () => day(1)).load()).requests).toEqual([])
  })
  it('Regenerates the demo after 3 days so trips are never all in the past', async () => {
    const store = memoryStorage()
    const first = await createLocalRepository(store, () => day(0)).load()
    await createLocalRepository(store, () => day(0)).save({ ...first, requests: [] })
    const later = await createLocalRepository(store, () => day(4)).load()
    expect(later.seededAt).toBe(day(4).toISOString())
    expect(later.requests.length).toBeGreaterThan(0)
  })
  it('Starts over instead of crashing if the saved data is corrupt', async () => {
    const store = memoryStorage()
    store.setItem(STORAGE_KEY, '{not json')
    expect((await createLocalRepository(store, () => day(0)).load()).users).toHaveLength(12)
  })
  it('"Reset demo data" throws away changes', async () => {
    const store = memoryStorage()
    const repo = createLocalRepository(store, () => day(0))
    await repo.save({ ...(await repo.load()), trips: [] })
    expect((await repo.reset()).trips.length).toBeGreaterThan(25)
  })
})
