import { describe, expect, it } from 'vitest'
import { detourKm, distanceKm, EARTH_RADIUS_KM, isDetourAcceptable, routeCompatible, type LatLng } from './geo'
import { PLACES_BY_ID } from '../config/places'

const P = (id: string) => PLACES_BY_ID[id]!

/** A point exactly `km` due north (negative = south) of `from`. Meridians are great circles, so this is exact. */
const north = (from: LatLng, km: number): LatLng => ({ lat: from.lat + ((km / EARTH_RADIUS_KM) * 180) / Math.PI, lng: from.lng })

const gate = P('iitk')

describe('Straight-line distance (stated prototype assumption)', () => {
  it('IIT Kanpur main gate to Kanpur Central is about 13 km as the crow flies', () => {
    expect(distanceKm(gate, P('kanpurCentral'))).toBeGreaterThan(12)
    expect(distanceKm(gate, P('kanpurCentral'))).toBeLessThan(14)
  })
  it('Distance is the same in both directions', () => {
    expect(distanceKm(P('zsquare'), P('kalyanpur'))).toBeCloseTo(distanceKm(P('kalyanpur'), P('zsquare')), 9)
  })
})

describe('Rule: pickups must be within 2 km of each other', () => {
  const far = north(gate, 50)
  it('Pickups exactly 2 km apart can share a ride', () => {
    expect(routeCompatible([gate, north(gate, 2)], [far, far]).compatible).toBe(true)
  })
  it('Pickups 2.01 km apart cannot', () => {
    expect(routeCompatible([gate, north(gate, 2.01)], [far, far])).toEqual({ compatible: false, reason: 'pickup' })
  })
  it('A Kalyanpur pickup is too far from the campus gate (about 4.5 km)', () => {
    expect(routeCompatible([gate, P('kalyanpur')], [P('kanpurCentral'), P('kanpurCentral')]).compatible).toBe(false)
  })
})

describe('Rule: drops within 2 km count as the same destination', () => {
  const y = north(gate, 30)
  it('Drops exactly 2 km apart are the same destination', () => {
    expect(routeCompatible([gate, gate], [y, north(y, 2)])).toEqual({ compatible: true, sameDestination: true, detourKm: 0 })
  })
  it('Drops 2.01 km apart are not the same destination, so the detour rule decides', () => {
    const r = routeCompatible([gate, gate], [y, north(y, 2.01)])
    expect(r.compatible && r.sameDestination).toBe(false)
  })
})

describe('Rule: "on the way" = detour ≤ 25% of the direct distance AND ≤ 8 km', () => {
  // Far drop 20 km north. A near drop x km *south* adds 2x km of detour, so 2.5 km south = exactly 25%.
  const y20 = north(gate, 20)
  it('A detour of exactly 25% (5 km on a 20 km trip) is accepted', () => {
    const r = routeCompatible([gate, gate], [north(gate, -2.5), y20])
    expect(r.compatible).toBe(true)
    if (r.compatible) expect(r.detourKm).toBeCloseTo(5, 6)
  })
  it('A detour just over 25% (5.02 km on a 20 km trip) is rejected', () => {
    expect(routeCompatible([gate, gate], [north(gate, -2.51), y20])).toMatchObject({ compatible: false, reason: 'detour' })
  })

  const y40 = north(gate, 40)
  it('On a 40 km trip, a detour of exactly 8 km (20%) is accepted', () => {
    expect(routeCompatible([gate, gate], [north(gate, -4), y40]).compatible).toBe(true)
  })
  it('On a 40 km trip, 8.02 km is rejected by the 8 km cap even though it is only 20% of the distance', () => {
    expect(routeCompatible([gate, gate], [north(gate, -4.01), y40])).toMatchObject({ compatible: false, reason: 'detour' })
  })
  it('The boundary check itself: 25% and 8 km both inclusive', () => {
    expect(isDetourAcceptable(5, 20)).toBe(true)
    expect(isDetourAcceptable(5.001, 20)).toBe(false)
    expect(isDetourAcceptable(8, 100)).toBe(true)
    expect(isDetourAcceptable(8.001, 100)).toBe(false)
  })

  it('From campus, Z Square Mall is on the way to Kanpur Central (under 1 km extra)', () => {
    const r = routeCompatible([gate, gate], [P('zsquare'), P('kanpurCentral')])
    expect(r).toMatchObject({ compatible: true, sameDestination: false })
    if (r.compatible) expect(r.detourKm).toBeLessThan(1)
  })
  it('Three drops in a straight line add no detour at all', () => {
    expect(detourKm(gate, [north(gate, 30), north(gate, 10), north(gate, 20)]).detourKm).toBeCloseTo(0, 9)
  })
})

describe('Rule: return trips work the same way', () => {
  const central = P('kanpurCentral')
  it('Central → campus and Central → Kalyanpur share: Kalyanpur is on the way back', () => {
    expect(routeCompatible([central, central], [gate, P('kalyanpur')]).compatible).toBe(true)
  })
  it('Central → campus and Central → Lucknow Airport go opposite ways, so they do not share', () => {
    expect(routeCompatible([central, central], [gate, P('lkoAirport')])).toMatchObject({ compatible: false, reason: 'detour' })
  })
})
