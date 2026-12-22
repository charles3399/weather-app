import { describe, expect, it } from 'vitest'
import { dailyForecast } from '../src/lib/forecast'

const HOUR = 3600
const at = (iso) => Date.parse(iso) / 1000
const entries = (start, count, make = () => ({})) => Array.from({ length: count }, (_, i) => {
  const time = at(start) + i * 3 * HOUR
  return { time, min: 10, max: 12, condition: { main: 'Clouds', description: 'clouds', night: false }, ...make(time, i) }
})
const build = (now, start, timezone, make) =>
  dailyForecast({ forecast: entries(start, 40, make), timezone, current: { time: at(now) } })

describe('dailyForecast', () => {
  it("uses the city's calendar, not UTC or the visitor's", () => {
    // Tue 20:00 UTC is already Wed 05:00 in Tokyo, and still Tue 10:00 in Honolulu.
    const args = ['2026-12-22T20:00:00Z', '2026-12-22T21:00:00Z']
    expect(build(...args, 9 * HOUR).map((d) => d.label)).toEqual(['Rest of today', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
    expect(build(...args, -10 * HOUR).map((d) => d.label)).toEqual(['Rest of today', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
  })

  it('does not call tomorrow "today" late in the evening', () => {
    const days = build('2026-12-22T23:30:00Z', '2026-12-23T00:00:00Z', 0)
    expect(days.map((d) => d.label)).toEqual(['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
  })

  it('handles half-hour time zones', () => {
    // 18:00 UTC is 23:30 in India, 21:00 UTC is 02:30 the next day.
    const days = build('2026-12-22T17:00:00Z', '2026-12-22T18:00:00Z', 5.5 * HOUR, (_, i) => ({ min: i, max: i }))
    expect(days[0]).toMatchObject({ label: 'Rest of today', min: 0, max: 0 })
    expect(days[1]).toMatchObject({ label: 'Wednesday', min: 1, max: 8 })
  })

  it('takes the low and high of the whole day and its usual daytime weather', () => {
    const make = (time, i) => {
      const night = new Date(time * 1000).getUTCHours() < 6
      return { min: i, max: i + 1, condition: { main: night ? 'Clear' : i === 2 ? 'Rain' : 'Snow', description: '', night } }
    }
    const [today] = build('2026-12-22T00:00:00Z', '2026-12-22T00:00:00Z', 0, make)
    expect(today).toMatchObject({ min: 0, max: 8, condition: { main: 'Snow', night: false } })
  })

  it('copes with an empty forecast', () => {
    expect(dailyForecast({ forecast: [], timezone: 0, current: { time: 0 } })).toEqual([])
  })
})
