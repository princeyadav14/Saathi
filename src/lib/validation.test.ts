import { describe, expect, it } from 'vitest'
import { defaultFlexLater, validateTrip } from './validation'
import { at, trip, USERS } from './__fixtures__/personas'

describe('Rule: catching a train or flight means "can leave later" defaults to 0', () => {
  it('Train → 0 min later', () => expect(defaultFlexLater('train')).toBe(0))
  it('Flight → 0 min later', () => expect(defaultFlexLater('flight')).toBe(0))
  it('An outing keeps the normal 30 min default', () => expect(defaultFlexLater('outing')).toBe(30))
})

describe('Post a trip form validation', () => {
  it('A normal trip from Aman has no errors', () => {
    expect(validateTrip(trip('aman'), USERS.aman)).toEqual({})
  })
  it('Pickup and destination cannot be the same place', () => {
    expect(validateTrip(trip('aman', { toPlaceId: 'iitk-gate' }), USERS.aman).places).toBeDefined()
  })
  it('The span must end after it starts', () => {
    expect(validateTrip(trip('aman', { windowStart: at('18:00'), windowEnd: at('17:00') }), USERS.aman).window).toBeDefined()
  })
  it('Flexibility of exactly 1 day is allowed, 1 day and 1 minute is not', () => {
    expect(validateTrip(trip('aman', { flexEarlierMin: 1440 }), USERS.aman).flexEarlierMin).toBeUndefined()
    expect(validateTrip(trip('aman', { flexEarlierMin: 1441 }), USERS.aman).flexEarlierMin).toBeDefined()
    expect(validateTrip(trip('aman', { flexLaterMin: -1 }), USERS.aman).flexLaterMin).toBeDefined()
  })
  it('A group of 7 that only allows autos and cabs is told it needs a big auto', () => {
    expect(validateTrip(trip('aman', { groupSize: 7, vehiclePrefs: ['auto', 'cab'] }), USERS.aman).groupSize).toMatch(/need a big auto/)
  })
  it('Kabir, who has not set a gender, cannot ask for same-gender-only rides', () => {
    expect(validateTrip(trip('kabir', { sameGenderOnly: true }), USERS.kabir).sameGenderOnly).toBeDefined()
  })
  it('Priya, who has, can', () => {
    expect(validateTrip(trip('priya', { sameGenderOnly: true }), USERS.priya).sameGenderOnly).toBeUndefined()
  })
})
