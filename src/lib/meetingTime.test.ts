import { describe, expect, it } from 'vitest'
import { bestMeetingTime, earliestMeetingMin, fromMin, leavingSoon } from './time'
import { evaluateRide, evaluateTrip } from './matching'
import { formatMeeting } from './format'
import { at, ctx, ride, trip } from './__fixtures__/personas'

const span = (start: string, end: string, flexEarlierMin = 0, flexLaterMin = 0, day = 10) => ({
  windowStart: at(start, day),
  windowEnd: at(end, day),
  flexEarlierMin,
  flexLaterMin,
})
const iso = (hhmm: string, day = 10) => new Date(at(hhmm, day)).toISOString()

describe('Rule: meeting times are at least 15 minutes away and on a 5-minute mark', () => {
  const now = new Date(at('21:23', 10))

  it('At 9:23 PM the earliest meeting time offered is 9:40 PM (never "9:24 PM")', () => {
    expect(fromMin(earliestMeetingMin(now))).toBe(iso('21:40'))
  })
  it('At exactly 9:25 PM the earliest is 9:40 PM, and at 9:26 PM it is 9:45 PM', () => {
    expect(fromMin(earliestMeetingMin(new Date(at('21:25', 10))))).toBe(iso('21:40'))
    expect(fromMin(earliestMeetingMin(new Date(at('21:26', 10))))).toBe(iso('21:45'))
  })
  it('Aman and Rohan both free 9–11 PM, asking at 9:23 PM, meet at 9:40 PM with no change for either', () => {
    const m = bestMeetingTime(span('21:00', '23:00'), span('21:00', '23:00'), earliestMeetingMin(now))!
    expect(fromMin(m.time)).toBe(iso('21:40'))
    expect([m.adjA, m.adjB]).toEqual([0, 0])
  })
  it('Spans that start on an odd minute still meet on a 5-minute mark (5:02 PM start gives 5:05 PM)', () => {
    const m = bestMeetingTime(span('17:02', '18:03', 0, 0, 12), span('17:00', '18:00', 0, 0, 12))!
    expect(fromMin(m.time)).toBe(iso('17:05', 12))
  })
  it('Every time offered, for a spread of odd spans, is a multiple of 5 minutes', () => {
    const cases: [string, string, string, string][] = [
      ['17:01', '17:59', '17:33', '19:07'],
      ['08:11', '09:12', '09:13', '10:29'],
      ['22:48', '23:31', '23:02', '23:58'],
    ]
    for (const [a, b, c, d] of cases) {
      const m = bestMeetingTime(span(a, b, 7, 13), span(c, d, 3, 11))
      if (m) expect(m.time % 5).toBe(0)
    }
  })
  it('Two trips that both leave by 9:33 PM cannot be met at 9:23 PM: nothing 15 minutes away fits', () => {
    expect(bestMeetingTime(span('21:00', '21:33'), span('21:00', '21:33'), earliestMeetingMin(now))).toBeNull()
  })
  it('Exactly 15 minutes of room is enough: windows ending 9:40 PM still work at 9:23 PM', () => {
    const m = bestMeetingTime(span('21:00', '21:40'), span('21:00', '21:40'), earliestMeetingMin(now))!
    expect(fromMin(m.time)).toBe(iso('21:40'))
  })
})

describe('Meeting time in matches', () => {
  const now = new Date(at('21:23', 10))
  const aman = trip('aman', { windowStart: at('21:00', 10), windowEnd: at('22:00', 10) })

  it('At 9:23 PM, Aman (9–10 PM) and Rohan (9:30–10:30 PM) are a Perfect match at 9:40 PM, not 9:30 or 9:23', () => {
    const rohan = trip('rohan', { windowStart: at('21:30', 10), windowEnd: at('22:30', 10) })
    const r = evaluateTrip(aman, rohan, ctx([aman, rohan], [], now))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.match.meetingTime).toBe(iso('21:40'))
      expect(r.match.kind).toBe('perfect')
    }
  })
  it('Rohan leaving 9:00–9:30 PM cannot be met at 9:23 PM, so no match', () => {
    const soon = trip('rohan', { windowStart: at('21:00', 10), windowEnd: at('21:30', 10) })
    expect(evaluateTrip(aman, soon, ctx([aman, soon], [], now))).toEqual({ ok: false, reason: 'time' })
  })
  it('A ride that meets in 10 minutes cannot be joined', () => {
    const host = trip('rohan', { id: 'h', windowStart: at('21:00', 10), windowEnd: at('22:00', 10) })
    const sn = trip('sneha', { id: 's', windowStart: at('21:00', 10), windowEnd: at('22:00', 10) })
    const soonRide = ride('soon', [host, sn], { meetingTime: at('21:33', 10) })
    expect(evaluateRide(aman, soonRide, ctx([host, sn, aman], [soonRide], now))).toEqual({ ok: false, reason: 'expired' })
  })
})

describe('Rule: "Leaving soon" when the leave window ends within the next hour', () => {
  const now = new Date(at('21:00', 10))
  const t = (start: string, end: string, flexLater = 0, day = 10) => span(start, end, 0, flexLater, day)

  it('A window ending in 40 minutes is leaving soon', () => expect(leavingSoon(t('20:00', '21:40'), now)).toBe(true))
  it('A window ending in exactly 60 minutes is leaving soon', () => expect(leavingSoon(t('20:00', '22:00'), now)).toBe(true))
  it('A window ending in 61 minutes is not', () => expect(leavingSoon(t('20:00', '22:01'), now)).toBe(false))
  it('A window tomorrow is not', () => expect(leavingSoon(t('08:00', '09:00', 0, 11), now)).toBe(false))
  it('A window that ended 10 minutes ago and cannot flex is expired, so not "leaving soon"', () => {
    expect(leavingSoon(t('19:00', '20:50'), now)).toBe(false)
  })
  it('The same window with 30 min of later flex is still live and leaving soon', () => {
    expect(leavingSoon(t('19:00', '20:50', 30), now)).toBe(true)
  })
})

describe('Copy: meeting time on cards', () => {
  const now = new Date(at('21:23', 10))
  it('Today shows just the time: "9:40 PM"', () => expect(formatMeeting(at('21:40', 10), now)).toBe('9:40 PM'))
  it('Tomorrow says so: "Tomorrow, 9:40 AM"', () => expect(formatMeeting(at('09:40', 11), now)).toBe('Tomorrow, 9:40 AM'))
  it('Later days show the weekday and date: "Sat 12 Dec, 5:30 PM"', () => expect(formatMeeting(at('17:30', 12), now)).toBe('Sat 12 Dec, 5:30 PM'))
})
