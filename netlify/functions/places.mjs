import { ApiError, jsonHandler, openWeather, readCoordinates } from '../lib/openweather.mjs'

const MAX_RESULTS = 5
const MAX_QUERY_LENGTH = 100

const toPlace = ({ name, state, country, lat, lon }) => ({
  name,
  state: state ?? null,
  country,
  lat: Math.round(lat * 100) / 100,
  lon: Math.round(lon * 100) / 100
})

// OpenWeather can list the same town more than once.
const unique = (places) => {
  const seen = new Set()
  return places.filter(({ name, state, country }) => {
    const id = [name, state, country].join('|')
    return seen.has(id) ? false : seen.add(id)
  })
}

export default jsonHandler({ cacheSeconds: 86400, vary: ['q', 'lat', 'lon'] }, async (params) => {
  if (!params.has('q')) {
    const { lat, lon } = readCoordinates(params)
    const found = await openWeather('/geo/1.0/reverse', { lat, lon, limit: 1 })
    return { places: found.map(toPlace) }
  }

  const q = params.get('q').trim()
  if (!q || q.length > MAX_QUERY_LENGTH) {
    throw new ApiError(400, 'bad_request', `Enter a place name of up to ${MAX_QUERY_LENGTH} characters.`)
  }
  const found = await openWeather('/geo/1.0/direct', { q, limit: MAX_RESULTS })
  return { places: unique(found.map(toPlace)) }
})

export const config = {
  path: '/api/places',
  // Per visitor, per minute, so nobody can use up the OpenWeather quota.
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] }
}
