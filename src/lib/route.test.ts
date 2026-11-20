import { describe, expect, it } from 'vitest'
import { routeCompatible } from './route'

const leg = (fromPlaceId: string, toPlaceId: string) => ({ fromPlaceId, toPlaceId })

describe('Rule: everyone must share the same pickup place', () => {
  it('A campus-gate pickup and a Kalyanpur pickup never share, even to the same place', () => {
    expect(routeCompatible([leg('iitk-gate', 'kanpur-central'), leg('kalyanpur', 'kanpur-central')])).toEqual({
      compatible: false,
      reason: 'pickup',
    })
  })
})

describe('Rule: same destination always matches', () => {
  it('Two people from the gate to Kanpur Central share', () => {
    expect(routeCompatible([leg('iitk-gate', 'kanpur-central'), leg('iitk-gate', 'kanpur-central')])).toEqual({
      compatible: true,
      sameDestination: true,
      dropOrder: ['kanpur-central'],
    })
  })
  it('Places on no route still match the exact same destination (two people to Lucknow Airport)', () => {
    expect(routeCompatible([leg('iitk-gate', 'lucknow-airport'), leg('iitk-gate', 'lucknow-airport')]).compatible).toBe(true)
  })
})

describe('Rule: different destinations match only along the same route, after the pickup', () => {
  it('Z Square and Kanpur Central are both on the city route: Z Square is dropped first', () => {
    expect(routeCompatible([leg('iitk-gate', 'kanpur-central'), leg('iitk-gate', 'z-square')])).toEqual({
      compatible: true,
      sameDestination: false,
      dropOrder: ['z-square', 'kanpur-central'],
    })
  })
  it('Three groups (Rawatpur, Anwarganj, Moti Jheel) are dropped in route order', () => {
    const r = routeCompatible([leg('iitk-gate', 'anwarganj'), leg('iitk-gate', 'rawatpur'), leg('iitk-gate', 'moti-jheel')])
    expect(r).toEqual({ compatible: true, sameDestination: false, dropOrder: ['rawatpur', 'moti-jheel', 'anwarganj'] })
  })
  it('Kanpur Central and Lucknow Airport are not on one route, so they do not share', () => {
    expect(routeCompatible([leg('iitk-gate', 'kanpur-central'), leg('iitk-gate', 'lucknow-airport')])).toEqual({
      compatible: false,
      reason: 'route',
    })
  })
  it('Kanpur Airport and Rave Moti are on no route and only match themselves', () => {
    expect(routeCompatible([leg('iitk-gate', 'kanpur-airport'), leg('iitk-gate', 'rave-moti')]).compatible).toBe(false)
  })
  it('From Rawatpur, Kanpur Central (ahead) and campus (behind) go opposite ways', () => {
    expect(routeCompatible([leg('rawatpur', 'kanpur-central'), leg('rawatpur', 'iitk-gate')])).toEqual({
      compatible: false,
      reason: 'route',
    })
  })
})

describe('Rule: return trips read the route in reverse', () => {
  it('From Kanpur Central, Rawatpur and campus share: Rawatpur is dropped first on the way back', () => {
    expect(routeCompatible([leg('kanpur-central', 'iitk-gate'), leg('kanpur-central', 'rawatpur')])).toEqual({
      compatible: true,
      sameDestination: false,
      dropOrder: ['rawatpur', 'iitk-gate'],
    })
  })
})
