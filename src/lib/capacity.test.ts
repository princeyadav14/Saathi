import { describe, expect, it } from 'vitest'
import { commonVehicles, groupFitError, planVehicle } from './capacity'

describe('Rule: combined people must fit a vehicle every group accepts (smallest one is chosen)', () => {
  it('Two solo travellers who accept anything fit in an auto, with 1 seat left', () => {
    expect(planVehicle(2, [['auto', 'cab'], ['auto', 'cab', 'bigCab']])).toEqual({ vehicle: 'auto', seatsLeft: 1, changed: false })
  })
  it('Edge case: a group of 2 and a group of 2 fill a cab exactly, 0 seats left', () => {
    expect(planVehicle(4, [['cab'], ['cab']])).toEqual({ vehicle: 'cab', seatsLeft: 0, changed: false })
  })
  it('A group of 2 and a group of 3 who only accept cabs cannot share (5 > 4)', () => {
    expect(planVehicle(5, [['cab'], ['cab']])).toBeNull()
  })
  it('The same 2 + 3 fit in a big cab if both accept one, with 1 seat left', () => {
    expect(planVehicle(5, [['cab', 'bigCab'], ['cab', 'bigCab']])).toEqual({ vehicle: 'bigCab', seatsLeft: 1, changed: false })
  })
  it('An auto-only group and a cab-only group never share, whatever the numbers', () => {
    expect(commonVehicles([['auto'], ['cab']])).toEqual([])
    expect(planVehicle(2, [['auto'], ['cab']])).toBeNull()
  })
  it('Eight people fit only in a big auto', () => {
    expect(planVehicle(8, [['auto', 'cab', 'bigCab', 'bigAuto']])).toEqual({ vehicle: 'bigAuto', seatsLeft: 0, changed: false })
  })
})

describe('Rule: an existing ride keeps filling until its vehicle is full', () => {
  it('A cab ride with 3 people takes 1 more and stays a cab, now full', () => {
    expect(planVehicle(4, [['cab', 'bigCab'], ['cab']], 'cab')).toEqual({ vehicle: 'cab', seatsLeft: 0, changed: false })
  })
  it('A cab ride with 3 people can take a group of 2 by switching to a big cab, if everyone accepts one', () => {
    expect(planVehicle(5, [['cab', 'bigCab'], ['cab', 'bigCab']], 'cab')).toEqual({ vehicle: 'bigCab', seatsLeft: 1, changed: true })
  })
  it('It cannot switch if anyone in the ride only accepts a cab', () => {
    expect(planVehicle(5, [['cab', 'bigCab'], ['cab']], 'cab')).toBeNull()
  })
  it('A ride stays in its vehicle even when a smaller one would now do', () => {
    expect(planVehicle(3, [['auto', 'bigCab'], ['auto', 'bigCab']], 'bigCab')).toEqual({ vehicle: 'bigCab', seatsLeft: 3, changed: false })
  })
})

describe('Edge case: a group too big for any vehicle it allows (form check)', () => {
  it('A group of 7 that only allows autos and cabs is told it needs a big auto', () => {
    expect(groupFitError(7, ['auto', 'cab'])).toBe("7 people need a big auto. Add it to the vehicles you're okay with.")
  })
  it('A group of 5 that only allows autos is told it needs a big cab', () => {
    expect(groupFitError(5, ['auto'])).toBe("5 people need a big cab. Add it to the vehicles you're okay with.")
  })
  it('A group of 4 in a cab is fine', () => {
    expect(groupFitError(4, ['cab'])).toBeNull()
  })
  it('Groups of 0 or 9 are outside the 1–8 range', () => {
    expect(groupFitError(0, ['cab'])).toMatch(/between 1 and 8/)
    expect(groupFitError(9, ['bigAuto'])).toMatch(/between 1 and 8/)
  })
  it('At least one vehicle type must be picked', () => {
    expect(groupFitError(1, [])).toBe('Pick at least one vehicle type')
  })
})
