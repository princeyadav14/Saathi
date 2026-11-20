// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { parse } from 'date-fns'
import { buildSeed } from '../data/seed'
import type { Repository } from '../data/repository'
import type { Trip } from '../data/types'
import { addDays, ymd } from '../lib/dateInput'
import { fixedRepository, searchTo, start } from './helpers'

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

/** Start already signed in as a seeded persona. */
function startAs(personaId: string, path: string, repository?: Repository) {
  window.localStorage.setItem('saathi:session:v1', personaId)
  return start(path, repository)
}

/** A trip from the campus gate to Rave Moti that leaves between `fromMin` and `toMin` minutes from now. */
function tripSoon(id: string, userId: string, fromMin: number, toMin: number): Trip {
  const round = (m: number) => Math.ceil((Date.now() + m * 60_000) / 300_000) * 300_000
  return {
    id,
    userId,
    fromPlaceId: 'iitk-gate',
    toPlaceId: 'rave-moti',
    windowStart: new Date(round(fromMin)).toISOString(),
    windowEnd: new Date(round(toMin)).toISOString(),
    flexEarlierMin: 0,
    flexLaterMin: 0,
    groupSize: 1,
    vehiclePrefs: ['auto', 'cab', 'bigCab', 'bigAuto'],
    sameGenderOnly: false,
    status: 'open',
    createdAt: new Date().toISOString(),
  }
}

describe('Match card: meeting time first, compromise on the same line, "Leaving soon" label', () => {
  it('Dev leaves within the hour: his card says "Leaving soon" and opens with a 5-minute meeting time at least 15 minutes away', async () => {
    const seed = buildSeed(new Date())
    const soon = tripSoon('soon', 'dev', 20, 50)
    const user = startAs('kabir', '/', fixedRepository({ ...seed, trips: [...seed.trips, soon] }))
    await screen.findByRole('heading', { name: 'Where to?', level: 1 })
    const startedAt = Date.now()
    await searchTo(user, 'Rave Moti', ymd(new Date(soon.windowStart)))

    const card = await screen.findByRole('article', { name: /Perfect match: Dev Patel/ })
    expect(within(card).getByText('Leaving soon')).toBeTruthy()

    const line = within(card).getByTestId('meeting-line').textContent ?? ''
    expect(line).toMatch(/^(Tomorrow, )?\d{1,2}:\d{2} [AP]M · No change for either of you$/)
    const timeText = /(\d{1,2}:\d{2} [AP]M)/.exec(line)![1]!
    expect(Number(timeText.split(':')[1]!.slice(0, 2)) % 5).toBe(0)
    let meeting = parse(timeText, 'h:mm a', new Date())
    if (meeting.getTime() < startedAt - 60_000) meeting = new Date(meeting.getTime() + 86_400_000)
    expect(meeting.getTime() - startedAt).toBeGreaterThanOrEqual(14 * 60_000)
  }, 30_000)

  it('A trip leaving days from now has no "Leaving soon" label', async () => {
    const seed = buildSeed(new Date())
    const user = startAs('kabir', '/', fixedRepository(seed))
    await screen.findByRole('heading', { name: 'Where to?', level: 1 })
    await searchTo(user, 'Rave Moti', ymd(addDays(new Date(), 6)))
    const far = await screen.findByRole('article', { name: /Ananya Das/ })
    expect(within(far).queryByText('Leaving soon')).toBeNull()
  }, 30_000)

  it('The leave window is small grey text below, not the headline', async () => {
    const user = startAs('kabir', '/')
    await screen.findByRole('heading', { name: 'Where to?', level: 1 })
    await searchTo(user, 'Kanpur Central', ymd(addDays(new Date(), 2)))
    const card = await screen.findByRole('article', { name: /Aman Verma/ })
    const window_ = within(card).getByText(/Their leave window:/)
    expect(window_.parentElement?.className).toContain('text-[13px]')
    expect(window_.parentElement?.className).toContain('text-muted')
    expect(within(card).getByTestId('meeting-line').querySelector('strong')).toBeTruthy()
  }, 30_000)
})

describe('Incoming request: what accepting means for me', () => {
  it('Aman sees "You\'d leave 10 min earlier · They\'d leave 5 min later" and "3 people · Fits in a cab · 1 seat left" for Ishaan\'s request', async () => {
    startAs('aman', '/trips')
    const req = await screen.findByRole('article', { name: 'Request from Ishaan Reddy' })
    expect(within(req).getByTestId('impact-line').textContent).toContain("You'd leave 10 min earlier · They'd leave 5 min later")
    expect(within(req).getByTestId('impact-vehicle').textContent).toBe('3 people · Fits in a cab · 1 seat left')
  }, 30_000)
})

describe('Flexibility chips stay on one line', () => {
  it('Both controls show None, 15m, 30m, 1h, 3h and 1 day in a single non-wrapping, sideways-scrollable row', async () => {
    startAs('kabir', '/post')
    await screen.findByRole('heading', { name: 'Post a trip' })
    const rows = screen.getAllByTestId('flex-chips')
    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(row.className).toContain('flex-nowrap')
      expect(row.className).toContain('overflow-x-auto')
      expect(within(row).getAllByRole('button').map((b) => b.textContent)).toEqual(['None', '15m', '30m', '1h', '3h', '1 day'])
    }
    // Picking one still works.
    fireEvent.click(within(rows[0]!).getByRole('button', { name: /1 day/ }))
    expect(within(rows[0]!).getByRole('button', { name: /1 day/ }).getAttribute('aria-pressed')).toBe('true')
  }, 30_000)
})
