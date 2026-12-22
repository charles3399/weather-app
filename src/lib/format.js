const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

/** Whole degrees from Celsius, e.g. "6°". */
export function temperature(celsius, unit) {
  const value = Math.round(unit === 'F' ? celsius * 9 / 5 + 32 : celsius)
  return `${value === 0 ? 0 : value}°` // avoids "-0°"
}

/** Wind from meters per second: km/h with Celsius, mph with Fahrenheit. */
export const windSpeed = (metersPerSecond, unit) =>
  unit === 'F' ? `${Math.round(metersPerSecond * 2.23694)} mph` : `${Math.round(metersPerSecond * 3.6)} km/h`

/** A Unix time shown on the place's own clock. OpenWeather sends 0 when the sun does not rise or set. */
export const localTime = (unixSeconds, offsetSeconds) =>
  unixSeconds ? timeFormat.format((unixSeconds + offsetSeconds) * 1000) : 'None today'

export const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1)
