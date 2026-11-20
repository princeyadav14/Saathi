// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, screen, within } from '@testing-library/react'
import { addDays, ymd } from '../lib/dateInput'
import { openTrips, pickPlace, signInAs, start, switchTo, searchTo } from './helpers'

/**
 * Scripted persona scenarios 2 to 6 (scenario 1, the full request flow, is in demoFlow.test.tsx).
 * They run against the seeded demo data, so dates are relative to today.
 */
const day = (n: number) => ymd(addDays(new Date(), n))

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

describe('Scenario 2: different destinations on the same route share; other routes do not', () => {
  it('Kabir sees Z Square, Rawatpur and Anwarganj trips as on the way to Central, and nothing for Lucknow Airport', async () => {
    const user = start()
    await signInAs(user, 'Kabir Singh')
    await searchTo(user, 'Kanpur Central', day(2))

    const meera = await screen.findByRole('article', { name: /Meera Nair/ })
    expect(within(meera).getByText('Drops at Z Square first, then goes on to Central')).toBeTruthy()
    const dev = screen.getByRole('article', { name: /Dev Patel/ })
    expect(within(dev).getByText('Drops at Rawatpur first, then goes on to Central')).toBeTruthy()
    const ananya = screen.getByRole('article', { name: /Ananya Das/ })
    expect(within(ananya).getByText('Drops you at Central first, then goes on to Anwarganj')).toBeTruthy()
    const aman = screen.getByRole('article', { name: /Aman Verma/ })
    expect(within(aman).getByText('Same destination')).toBeTruthy()

    await pickPlace(user, /Where to\?/, 'Lucknow Airport')
    await screen.findByText(/No one going to LKO Airport/)
    expect(screen.queryAllByRole('article')).toHaveLength(0)
  }, 30_000)
})

describe('Scenario 3: a flexible match from another day, with the compromise shown', () => {
  it('Searching Lucknow Airport on day 8 shows Aman as Perfect and Arjun (leaving day 9) as Flexible', async () => {
    const user = start()
    await signInAs(user, 'Kabir Singh')
    await searchTo(user, 'Lucknow Airport', day(8))

    const aman = await screen.findByRole('article', { name: /Perfect match: Aman Verma/ })
    expect(within(aman).getByText('No change for either of you')).toBeTruthy()
    const arjun = screen.getByRole('article', { name: /Flexible match: Arjun Mehta/ })
    expect(within(arjun).getByText("They'd leave 8 h earlier")).toBeTruthy()
    // Perfect matches are listed before flexible ones.
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent ?? '')
    expect(headings.findIndex((h) => h.startsWith('Perfect matches'))).toBeLessThan(headings.findIndex((h) => h.startsWith('Flexible matches')))
  }, 30_000)
})

describe('Scenario 4: same-gender-only trips are visible only to the same gender', () => {
  it("Priya's same-gender trip is hidden from Aman and from Kabir (no gender set), and visible to Sneha", async () => {
    const user = start()
    await signInAs(user, 'Aman Verma')
    await searchTo(user, 'Kanpur Central', day(1))
    await screen.findByRole('article', { name: /Kabir Singh/ })
    expect(screen.queryByRole('article', { name: /Priya Sharma/ })).toBeNull()

    await switchTo(user, 'Kabir Singh')
    await searchTo(user, 'Kanpur Central', day(1))
    await screen.findByRole('article', { name: /Ananya Das|Sneha Iyer|Rohan Gupta/ })
    expect(screen.queryByRole('article', { name: /Priya Sharma/ })).toBeNull()

    await switchTo(user, 'Sneha Iyer')
    await searchTo(user, 'Kanpur Central', day(1))
    expect(await screen.findByRole('article', { name: /Priya Sharma/ })).toBeTruthy()
  }, 40_000)
})

describe('Scenario 5: a group too big for the vehicles it allows is stopped', () => {
  it('7 people who only allow autos and cabs are told they need a big auto, and nothing is posted', async () => {
    const user = start()
    await signInAs(user, 'Ishaan Reddy')
    await user.click(screen.getByRole('link', { name: 'Post trip' }))
    await pickPlace(user, /Destination/, 'Kanpur Central')
    for (let i = 0; i < 6; i++) await user.click(screen.getByRole('button', { name: 'More: How many of you' }))
    await user.click(screen.getByRole('button', { name: /^big cab/ }))
    await user.click(screen.getByRole('button', { name: /^big auto/ }))
    expect((await screen.findByRole('alert')).textContent).toBe("7 people need a big auto. Add it to the vehicles you're okay with.")

    await user.click(screen.getByRole('button', { name: 'Post trip' }))
    expect(screen.queryByText(/Your trip is posted/)).toBeNull()

    // Adding the big auto back fixes it.
    await user.click(screen.getByRole('button', { name: /^big auto/ }))
    expect(screen.queryByText(/need a big auto/)).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Post trip' }))
    await screen.findByText(/Your trip is posted/)
  }, 30_000)
})

describe('Scenario 6: when the host cancels, the ride ends and the other trip is open and searchable again', () => {
  it("Rohan (host) cancels: Sneha's trip goes back to Open, and Kabir can find it on its own", async () => {
    const user = start()
    await signInAs(user, 'Rohan Gupta')
    await openTrips(user)
    expect(screen.getByLabelText('Your ride')).toBeTruthy()
    const trip = screen.getByRole('article', { name: 'Trip to Central' })
    await user.click(within(trip).getByRole('button', { name: 'Cancel trip' }))
    expect(within(trip).getByText(/cancelling ends the ride for everyone/)).toBeTruthy()
    await user.click(within(trip).getByRole('button', { name: 'Yes, cancel trip' }))
    await screen.findByText('Trip cancelled.')
    expect(screen.queryByLabelText('Your ride')).toBeNull()

    await switchTo(user, 'Sneha Iyer')
    await openTrips(user)
    const sneha = screen.getByRole('article', { name: 'Trip to Central' })
    expect(within(sneha).getByText('Open')).toBeTruthy()
    expect(within(sneha).queryByLabelText('Your ride')).toBeNull()

    await switchTo(user, 'Kabir Singh')
    await searchTo(user, 'Kanpur Central', day(1))
    expect(await screen.findByRole('article', { name: /Sneha Iyer/ })).toBeTruthy()
    expect(screen.queryByRole('article', { name: /Ride with Rohan/ })).toBeNull()
  }, 40_000)
})
