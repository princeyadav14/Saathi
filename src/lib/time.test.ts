import { describe, expect, it } from 'vitest'
import { adjustmentAt, bestMeetingTime, buildWindow, directionAt, fromMin, isExpired, toMin, widenedSpan } from './time'
import { at, NOW, trip } from './__fixtures__/personas'

const span = (start: string, end: string, flexEarlierMin = 0, flexLaterMin = 0, day = 12) => ({
  windowStart: at(start, day),
  windowEnd: at(end, day),
  flexEarlierMin,
  flexLaterMin,
})

describe('Rule: widened span = [start − earlier flex, end + later flex]', () => {
  it("Aman's 5–6 PM span, with 30 min earlier and 1 h later flex, widens to 4:30–7:00 PM", () => {
    const w = widenedSpan(span('17:00', '18:00', 30, 60))
    expect(fromMin(w.start)).toBe(new Date(at('16:30')).toISOString())
    expect(fromMin(w.end)).toBe(new Date(at('19:00')).toISOString())
  })
})

describe('Rule: adjustment = minutes outside your preferred span', () => {
  const aman = span('17:00', '18:00')
  it('Leaving at 5:30 PM inside a 5–6 PM span needs no adjustment', () => {
    expect(adjustmentAt(aman, toMin(at('17:30')))).toBe(0)
    expect(directionAt(aman, toMin(at('17:30')))).toBe('none')
  })
  it('Leaving at 4:20 PM for a 5–6 PM span means leaving 40 min earlier', () => {
    expect(adjustmentAt(aman, toMin(at('16:20')))).toBe(40)
    expect(directionAt(aman, toMin(at('16:20')))).toBe('earlier')
  })
  it('Leaving at 6:45 PM for a 5–6 PM span means leaving 45 min later', () => {
    expect(adjustmentAt(aman, toMin(at('18:45')))).toBe(45)
    expect(directionAt(aman, toMin(at('18:45')))).toBe('later')
  })
})

describe('Rule: best meeting time minimises the bigger adjustment, then the total, then is earliest', () => {
  it('Aman (5–6 PM) and Rohan (5:30–7 PM) overlap, so they meet at the earliest shared minute, 5:30 PM, with no change for either', () => {
    const m = bestMeetingTime(span('17:00', '18:00'), span('17:30', '19:00'))!
    expect(fromMin(m.time)).toBe(new Date(at('17:30')).toISOString())
    expect([m.adjA, m.adjB]).toEqual([0, 0])
  })

  it('Aman (5–6 PM, no flex later) and Rohan (6:30–7 PM, can leave 1 h early) meet at 6:00 PM: Rohan moves 30 min, Aman not at all', () => {
    const m = bestMeetingTime(span('17:00', '18:00', 30, 0), span('18:30', '19:00', 60, 0))!
    expect(fromMin(m.time)).toBe(new Date(at('18:00')).toISOString())
    expect([m.adjA, m.adjB]).toEqual([0, 30])
  })

  it('Aman (5–6 PM, can go 1 h later) and Rohan (7–8 PM, can go 1 h earlier) split the gap fairly: 6:30 PM, 30 min each', () => {
    const m = bestMeetingTime(span('17:00', '18:00', 0, 60), span('19:00', '20:00', 60, 0))!
    expect(fromMin(m.time)).toBe(new Date(at('18:30')).toISOString())
    expect([m.adjA, m.adjB]).toEqual([30, 30])
  })

  it('When Aman can only bend 15 min later, Rohan takes the rest: 6:15 PM, Aman 15 min later, Rohan 45 min earlier', () => {
    const m = bestMeetingTime(span('17:00', '18:00', 0, 15), span('19:00', '20:00', 120, 0))!
    expect(fromMin(m.time)).toBe(new Date(at('18:15')).toISOString())
    expect([m.adjA, m.adjB]).toEqual([15, 45])
  })

  it("Spans that don't overlap even after flexing give no meeting time", () => {
    expect(bestMeetingTime(span('09:00', '10:00', 30, 30), span('17:00', '18:00', 60, 60))).toBeNull()
  })

  it('Never proposes a time that has already passed', () => {
    // Both could leave 8–11 AM; it is now 9:00 AM, so the earliest offer is 9:00 AM, not 8:00.
    const m = bestMeetingTime(span('08:00', '11:00', 0, 0, 10), span('08:00', '11:00', 0, 0, 10), toMin(NOW.toISOString()))!
    expect(fromMin(m.time)).toBe(NOW.toISOString())
  })
})

describe('Edge case: flexibility off by one minute', () => {
  it("Rohan starting 6:31 PM with 30 min earlier flex misses Aman's 5–6 PM span by one minute", () => {
    expect(bestMeetingTime(span('17:00', '18:00'), span('18:31', '19:00', 30))).toBeNull()
  })
  it('With 31 min of flex Rohan just touches 6:00 PM, and touching counts as a match', () => {
    const m = bestMeetingTime(span('17:00', '18:00'), span('18:31', '19:00', 31))!
    expect(fromMin(m.time)).toBe(new Date(at('18:00')).toISOString())
    expect(m.adjB).toBe(31)
  })
})

describe('Edge case: spans that cross midnight', () => {
  it('"11 PM to 1 AM" on 12 Dec ends at 1 AM on 13 Dec', () => {
    const w = buildWindow('2026-12-12', '23:00', '01:00')
    expect(w.crossesMidnight).toBe(true)
    expect(w.windowStart).toBe(new Date(at('23:00')).toISOString())
    expect(w.windowEnd).toBe(new Date(at('01:00', 13)).toISOString())
  })
  it('"5 PM to 6 PM" stays on the same day', () => {
    const w = buildWindow('2026-12-12', '17:00', '18:00')
    expect(w.crossesMidnight).toBe(false)
    expect(w.windowEnd).toBe(new Date(at('18:00')).toISOString())
  })
  it('A night trip (11 PM–1 AM) and someone leaving 12:30–1:30 AM are a Perfect match at 12:30 AM', () => {
    const night = buildWindow('2026-12-12', '23:00', '01:00')
    const other = { windowStart: at('00:30', 13), windowEnd: at('01:30', 13), flexEarlierMin: 0, flexLaterMin: 0 }
    const m = bestMeetingTime({ ...night, flexEarlierMin: 0, flexLaterMin: 0 }, other)!
    expect(fromMin(m.time)).toBe(new Date(at('00:30', 13)).toISOString())
    expect([m.adjA, m.adjB]).toEqual([0, 0])
  })
})

describe('Edge case: a whole day of flexibility', () => {
  it('Meera (13 Dec, 6–7 PM, can leave 1 day early) meets Aman (12 Dec, 5–6 PM) by leaving exactly 1 day earlier', () => {
    const m = bestMeetingTime(span('17:00', '18:00'), span('18:00', '19:00', 1440, 0, 13))!
    expect(fromMin(m.time)).toBe(new Date(at('18:00')).toISOString())
    expect([m.adjA, m.adjB]).toEqual([0, 1440])
  })
})

describe('Rule: expired trips', () => {
  it('A trip from 8–9 AM today with no later flex has expired by 9:01 AM', () => {
    const t = trip('aman', { windowStart: at('08:00', 10), windowEnd: at('09:00', 10) })
    expect(isExpired(t, new Date(at('09:01', 10)))).toBe(true)
  })
  it('The same trip with 30 min later flex is still live at 9:01 AM', () => {
    const t = trip('aman', { windowStart: at('08:00', 10), windowEnd: at('09:00', 10), flexLaterMin: 30 })
    expect(isExpired(t, new Date(at('09:01', 10)))).toBe(false)
  })
})
