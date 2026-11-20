import { describe, expect, it } from 'vitest'
import { commonVehicles, groupFitError, planJoin, planVehicle } from './capacity'

describe('Rule: combined people must fit a vehicle every group accepts (smallest one is chosen)', () => {
  it('Two solo travellers who accept anything fit in an auto, with 1 seat left', () => {
    expect(planVehicle(2, [['auto', 'cab'], ['auto', 'cab', 'bigCab']])).toEqual({ vehicle: 'auto', seatsLeft: 1 })
  })
  it('Edge case: a group of 2 and a group of 2 fill a cab exactly, 0 seats left', () => {
    expect(planVehicle(4, [['cab'], ['cab']])).toEqual({ vehicle: 'cab', seatsLeft: 0 })
  })
  it('A group of 2 and a group of 3 who only accept cabs cannot share (5 > 4)', () => {
    expect(planVehicle(5, [['cab'], ['cab']])).toBeNull()
  })
  it('The same 2 + 3 fit in a big cab if both accept one, with 1 seat left', () => {
    expect(planVehicle(5, [['cab', 'bigCab'], ['cab', 'bigCab']])).toEqual({ vehicle: 'bigCab', seatsLeft: 1 })
  })
  it('An auto-only group and a cab-only group never share, whatever the numbers', () => {
    expect(commonVehicles([['auto'], ['cab']])).toEqual([])
    expect(planVehicle(2, [['auto'], ['cab']])).toBeNull()
  })
  it('Eight people fit only in a big auto', () => {
    expect(planVehicle(8, [['auto', 'cab', 'bigCab', 'bigAuto']])).toEqual({ vehicle: 'bigAuto', seatsLeft: 0 })
  })
})

describe('Rule: a ride keeps its vehicle and fills up until it is full', () => {
  it('A cab with 3 people takes 1 more and becomes full', () => {
    expect(planJoin('cab', 4, ['cab'])).toEqual({ vehicle: 'cab', seatsLeft: 0 })
  })
  it('A cab with 3 people cannot take a group of 2: there are no upgrades', () => {
    expect(planJoin('cab', 5, ['cab', 'bigCab'])).toBeNull()
  })
  it('Someone who only rides autos cannot join a cab ride', () => {
    expect(planJoin('cab', 2, ['auto'])).toBeNull()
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
