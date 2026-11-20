// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { AppProvider } from '../state/AppState'
import { addDays, ymd } from '../lib/dateInput'

const DAY = ymd(addDays(new Date(), 5)) // a day with no seeded trips from the campus gate

beforeEach(() => window.localStorage.clear())
afterEach(cleanup)

function start(path = '/welcome') {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppProvider>
        <App />
      </AppProvider>
    </MemoryRouter>,
  )
  return user
}

type U = ReturnType<typeof userEvent.setup>

async function signInAs(user: U, name: string) {
  await user.click(await screen.findByRole('button', { name: `Try demo as ${name}` }))
  await screen.findByRole('heading', { name: 'Where to?', level: 1 })
}

async function switchTo(user: U, name: string) {
  await user.click(screen.getByRole('link', { name: /Settings/ }))
  await user.click(await screen.findByRole('button', { name: `Switch to ${name}` }))
  await screen.findByRole('heading', { name: 'Where to?', level: 1 })
}

async function pickPlace(user: U, buttonName: RegExp, place: string) {
  await user.click(screen.getByRole('button', { name: buttonName }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: new RegExp(place) }))
}

async function searchTo(user: U, place: string) {
  await pickPlace(user, /Where to\?/, place)
  fireEvent.change(screen.getAllByLabelText('Pick date')[0]!, { target: { value: DAY } })
}

async function openTrips(user: U) {
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /My trips/ }))
  await screen.findByRole('heading', { name: 'My trips', level: 1 })
}

describe('Demo flow: post, find, request, accept, contact, join until full', () => {
  it('works end to end across three personas', async () => {
    const user = start()

    // A (Aman) posts a trip: campus gate to Rawatpur, 5 to 6 PM.
    await signInAs(user, 'Aman Verma')
    await user.click(screen.getByRole('link', { name: 'Post trip' }))
    await pickPlace(user, /Destination/, 'Rawatpur')
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: DAY } })
    fireEvent.change(screen.getByLabelText('Earliest time'), { target: { value: '17:00' } })
    fireEvent.change(screen.getByLabelText('Latest time'), { target: { value: '18:00' } })
    expect(screen.getByRole('status', { name: 'Summary' }).textContent).toMatch(/You'll see people leaving between 4:30 PM and 6:30 PM/)
    await user.click(screen.getByRole('button', { name: 'Post trip' }))
    await screen.findByText(/Your trip is posted/)

    // B (Kabir) searches, finds Aman as a Perfect match, and requests (posting first, pre-filled).
    await switchTo(user, 'Kabir Singh')
    await searchTo(user, 'Rawatpur')
    const card = await screen.findByRole('article', { name: /Perfect match: Aman Verma/ })
    expect(within(card).getByText('No change for either of you')).toBeTruthy()
    await user.click(within(card).getByRole('button', { name: 'Request to share' }))
    await user.click(await screen.findByRole('button', { name: 'Post trip' }))
    const sheet = await screen.findByRole('dialog', { name: 'Request to share' })
    expect(within(sheet).getByTestId('compromise-preview').textContent).toBe('No change for either of you')
    await user.click(within(sheet).getByRole('button', { name: 'Send request' }))
    await screen.findByText(/Request sent. You will see/)

    // Before Aman accepts, Kabir sees no WhatsApp link.
    await openTrips(user)
    expect(screen.queryByRole('link', { name: /WhatsApp/ })).toBeNull()
    expect(screen.getByText('Waiting')).toBeTruthy()

    // A sees the request with a badge, and accepts: a ride forms.
    await switchTo(user, 'Aman Verma')
    expect(screen.getByLabelText(/pending request/)).toBeTruthy()
    await openTrips(user)
    const req = screen.getByRole('article', { name: 'Request from Kabir Singh' })
    await user.click(within(req).getByRole('button', { name: 'Accept' }))
    const ride = await screen.findByLabelText('Your ride')
    expect(within(ride).getByText(/auto · 2 of 3 seats taken/)).toBeTruthy()
    expect(within(ride).getByRole('link', { name: /WhatsApp Kabir/ }).getAttribute('href')).toBe('https://wa.me/919000000005')

    // B now sees Aman's contact.
    await switchTo(user, 'Kabir Singh')
    await openTrips(user)
    const bRide = await screen.findByLabelText('Your ride')
    expect(within(bRide).getByRole('link', { name: /WhatsApp Aman/ }).getAttribute('href')).toBe('https://wa.me/919000000001')

    // C (Dev) sees the ride with a free seat and asks to join.
    await switchTo(user, 'Dev Patel')
    await searchTo(user, 'Rawatpur')
    const rideCard = await screen.findByRole('article', { name: /Ride with Aman \+ Kabir/ })
    await user.click(within(rideCard).getByRole('button', { name: 'Join ride (1 seat left)' }))
    await user.click(await screen.findByRole('button', { name: 'Post trip' }))
    const joinSheet = await screen.findByRole('dialog', { name: 'Join ride' })
    await user.click(within(joinSheet).getByRole('button', { name: 'Send request' }))
    await screen.findByText(/Request sent. You will see/)

    // A (the host) accepts: the auto is full.
    await switchTo(user, 'Aman Verma')
    await openTrips(user)
    await user.click(within(screen.getByRole('article', { name: 'Request from Dev Patel' })).getByRole('button', { name: 'Accept' }))
    const full = await screen.findByLabelText('Your ride')
    expect(within(full).getByText(/3 of 3 seats taken/)).toBeTruthy()
    expect(within(full).getByText('Full')).toBeTruthy()
    expect(screen.getByText('Ride full')).toBeTruthy()

    // A full ride is no longer offered to anyone else.
    await switchTo(user, 'Tanvi Joshi')
    await searchTo(user, 'Rawatpur')
    await screen.findByText(/No one going to Rawatpur/)
    expect(screen.queryByRole('article', { name: /Ride with/ })).toBeNull()
  }, 60_000)

  it('declining a request leaves both trips open', async () => {
    const user = start()
    await signInAs(user, 'Aman Verma')
    await openTrips(user)
    // Seeded: Ishaan has asked to share with Aman.
    const req = screen.getByRole('article', { name: 'Request from Ishaan Reddy' })
    await user.click(within(req).getByRole('button', { name: 'Decline' }))
    expect(screen.queryByRole('article', { name: 'Request from Ishaan Reddy' })).toBeNull()
    expect(screen.getByText(/No requests waiting/)).toBeTruthy()
  }, 30_000)

  it('guards: unsigned visitors go to Welcome, and only @iitk.ac.in emails are accepted', async () => {
    const user = start('/trips')
    await screen.findByRole('heading', { name: 'Saathi' })
    await user.type(screen.getByLabelText('IITK email'), 'someone@gmail.com')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText('Use your @iitk.ac.in email address')).toBeTruthy()
  }, 30_000)

  it('a new student can sign up with an IITK email and sees empty states', async () => {
    const user = start()
    await user.type(await screen.findByLabelText('IITK email'), 'newbie@iitk.ac.in')
    await user.type(screen.getByLabelText('Name'), 'Nina Kapoor')
    await user.selectOptions(screen.getByLabelText('Hall'), 'Hall 8')
    await user.type(screen.getByLabelText('WhatsApp number'), '+91 90000 00099')
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Where to?', level: 1 })
    await openTrips(user)
    expect(screen.getByText("You haven't posted a trip yet")).toBeTruthy()
  }, 30_000)

  it('Reset demo data brings the seeded trips back', async () => {
    const user = start()
    await signInAs(user, 'Aman Verma')
    await openTrips(user)
    await user.click(within(screen.getByRole('article', { name: 'Request from Ishaan Reddy' })).getByRole('button', { name: 'Decline' }))
    await user.click(screen.getByRole('link', { name: /Settings/ }))
    await user.click(screen.getByRole('button', { name: /Reset demo data/ }))
    await user.click(screen.getByRole('button', { name: 'Yes, reset' }))
    await screen.findByText('Demo data reset.')
    await openTrips(user)
    expect(await screen.findByRole('article', { name: 'Request from Ishaan Reddy' })).toBeTruthy()
  }, 30_000)
})
