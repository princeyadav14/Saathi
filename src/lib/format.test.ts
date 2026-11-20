import { describe, expect, it } from 'vitest'
import { compromiseText, detourText, formatDuration, formatSpan, peopleText, reachSummary, seatsText, vehicleText } from './format'
import { at } from './__fixtures__/personas'

describe('Copy: durations (≥ 60 min in hours + min, ≥ 24 h in days)', () => {
  it.each([
    [0, '0 min'],
    [40, '40 min'],
    [59, '59 min'],
    [60, '1 h'],
    [80, '1 h 20 min'],
    [180, '3 h'],
    [1439, '23 h 59 min'],
    [1440, '1 day'],
    [1500, '1 day 1 h'],
    [2880, '2 days'],
  ])('%i minutes reads as "%s"', (min, text) => {
    expect(formatDuration(min)).toBe(text)
  })
})

describe('Copy: the compromise, always from both sides', () => {
  const c = (my: number, me: 'earlier' | 'later' | 'none', their: number, them: 'earlier' | 'later' | 'none') =>
    compromiseText({ myAdjustmentMin: my, theirAdjustmentMin: their, adjustmentDirection: { me, them } })

  it('"No change for either of you" when both spans overlap', () => {
    expect(c(0, 'none', 0, 'none')).toBe('No change for either of you')
  })
  it('"You\'d leave 40 min earlier" when only I move', () => {
    expect(c(40, 'earlier', 0, 'none')).toBe("You'd leave 40 min earlier")
  })
  it('"They\'d leave 1 day earlier" when only they move', () => {
    expect(c(0, 'none', 1440, 'earlier')).toBe("They'd leave 1 day earlier")
  })
  it('Both sides when the gap is split: "You\'d leave 30 min later · They\'d leave 30 min earlier"', () => {
    expect(c(30, 'later', 30, 'earlier')).toBe("You'd leave 30 min later · They'd leave 30 min earlier")
  })
})

describe('Copy: vehicle, seats, people, detour', () => {
  it('"Fits in a cab" / "Fits in an auto" for regular vehicles', () => {
    expect(vehicleText('cab')).toBe('Fits in a cab')
    expect(vehicleText('auto')).toBe('Fits in an auto')
  })
  it('"Needs a big auto" / "Needs a big cab" for the bigger ones', () => {
    expect(vehicleText('bigAuto')).toBe('Needs a big auto')
    expect(vehicleText('bigCab')).toBe('Needs a big cab')
  })
  it('"Ride would switch to a big cab" when joining upgrades the vehicle', () => {
    expect(vehicleText('bigCab', true)).toBe('Ride would switch to a big cab')
  })
  it('Seats: "2 seats left", "1 seat left", "Full"', () => {
    expect([seatsText(2), seatsText(1), seatsText(0)]).toEqual(['2 seats left', '1 seat left', 'Full'])
  })
  it('People: "1 person", "3 people"', () => {
    expect([peopleText(1), peopleText(3)]).toEqual(['1 person', '3 people'])
  })
  it('Detour: "Same destination" or "On the way, +1.4 km"', () => {
    expect(detourText(0, true)).toBe('Same destination')
    expect(detourText(1.36, false)).toBe('On the way, +1.4 km')
  })
})

describe('Copy: times (IST)', () => {
  it('Same-day span: "4:30 PM – 6:00 PM, 12 Dec"', () => {
    expect(formatSpan(at('16:30'), at('18:00'))).toBe('4:30 PM – 6:00 PM, 12 Dec')
  })
  it('Span crossing midnight shows both dates', () => {
    expect(formatSpan(at('23:00'), at('01:00', 13))).toBe('11:00 PM, 12 Dec – 1:00 AM, 13 Dec')
  })
  it('Post-form live summary: 5–6 PM with 30 min earlier flex → "between 4:30 PM and 6:00 PM, 12 Dec"', () => {
    expect(reachSummary({ windowStart: at('17:00'), windowEnd: at('18:00'), flexEarlierMin: 30, flexLaterMin: 0 })).toBe(
      "You'll see people leaving between 4:30 PM and 6:00 PM, 12 Dec",
    )
  })
})
