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

export const exampleCities = [
  { name: 'Tokyo', state: null, country: 'JP', lat: 35.68, lon: 139.76 },
  { name: 'London', state: 'England', country: 'GB', lat: 51.51, lon: -0.13 },
  { name: 'New York', state: 'New York', country: 'US', lat: 40.71, lon: -74.01 },
  { name: 'Cairo', state: null, country: 'EG', lat: 30.04, lon: 31.24 },
  { name: 'Sydney', state: 'New South Wales', country: 'AU', lat: -33.87, lon: 151.21 }
]
