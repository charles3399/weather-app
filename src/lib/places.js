const countryNames = new Intl.DisplayNames('en', { type: 'region' })

export function countryName(code) {
  try {
    return countryNames.of(code) ?? code
  } catch {
    return code ?? ''
  }
}

/** "Texas, United States", leaving out a state that repeats the city name. */
export const placeRegion = ({ name, state, country }) =>
  [state !== name && state, countryName(country)].filter(Boolean).join(', ')

export const placeId = ({ name, lat, lon }) => `${name}|${lat}|${lon}`
