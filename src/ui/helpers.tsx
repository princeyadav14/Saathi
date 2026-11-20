import { render, screen, fireEvent, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { AppProvider } from '../state/AppState'
import type { Repository } from '../data/repository'

/** Shared steps for the UI scenario tests: drive the real screens like a person would. */

export type U = ReturnType<typeof userEvent.setup>

export function start(path = '/welcome', repository?: Repository): U {
  const user = userEvent.setup()
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppProvider repository={repository}>
        <App />
      </AppProvider>
    </MemoryRouter>,
  )
  return user
}

/** A repository that serves one fixed state, for tests that need exact data. */
export const fixedRepository = (state: Awaited<ReturnType<Repository['load']>>): Repository => ({
  load: async () => state,
  save: async () => {},
  reset: async () => state,
})

export async function signInAs(user: U, name: string) {
  await user.click(await screen.findByRole('button', { name: `Try demo as ${name}` }))
  await screen.findByRole('heading', { name: 'Where to?', level: 1 })
}

export async function switchTo(user: U, name: string) {
  await user.click(screen.getByRole('link', { name: /Settings/ }))
  await user.click(await screen.findByRole('button', { name: `Switch to ${name}` }))
  await screen.findByRole('heading', { name: 'Where to?', level: 1 })
}

export async function pickPlace(user: U, buttonName: RegExp, place: string) {
  await user.click(screen.getByRole('button', { name: buttonName }))
  const dialog = await screen.findByRole('dialog')
  await user.click(within(dialog).getByRole('button', { name: new RegExp(place) }))
}

/** On the Find screen: choose a destination and a date (yyyy-mm-dd). */
export async function searchTo(user: U, place: string, day: string) {
  await pickPlace(user, /Where to\?/, place)
  fireEvent.change(screen.getAllByLabelText('Pick date')[0]!, { target: { value: day } })
}

export async function openTrips(user: U) {
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /My trips/ }))
  await screen.findByRole('heading', { name: 'My trips', level: 1 })
}
