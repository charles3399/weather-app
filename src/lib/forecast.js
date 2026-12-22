const DAY = 86400
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' })

function mostCommon(conditions) {
  const counts = new Map()
  for (const { main } of conditions) counts.set(main, (counts.get(main) ?? 0) + 1)
  return conditions.reduce((best, next) => (counts.get(next.main) > counts.get(best.main) ? next : best))
}

/**
 * Turns 3-hour entries into days on the place's own calendar. OpenWeather only
 * sends upcoming hours, so the first day covers just the rest of today.
 */
export function dailyForecast({ forecast, timezone, current }, count = 5) {
  const dayOf = (time) => Math.floor((time + timezone) / DAY)
  const days = new Map()
  for (const entry of forecast) {
    const day = dayOf(entry.time)
    if (!days.has(day)) days.set(day, [])
    days.get(day).push(entry)
  }

  return [...days].slice(0, count).map(([day, entries]) => {
    const conditions = entries.map((entry) => entry.condition)
    const daytime = conditions.filter((condition) => !condition.night)
    return {
      day,
      label: day === dayOf(current.time) ? 'Rest of today' : weekday.format(day * DAY * 1000),
      min: Math.min(...entries.map((entry) => entry.min)),
      max: Math.max(...entries.map((entry) => entry.max)),
      condition: mostCommon(daytime.length ? daytime : conditions)
    }
  })
}
