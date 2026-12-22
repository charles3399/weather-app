/** An error whose message can be shown to the user. */
export class WeatherError extends Error {}

const FALLBACK = 'Something went wrong. Try again in a moment.'

async function get(path, params, signal) {
  let response
  try {
    response = await fetch(`${path}?${new URLSearchParams(params)}`, { signal })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new WeatherError("Can't connect. Check your internet connection and try again.")
  }

  // Netlify's own errors (rate limit, crash) are not JSON.
  const body = await response.json().catch(() => null)
  if (response.ok && body) return body
  if (response.status === 429) {
    throw new WeatherError('Too many requests right now. Try again in a minute.')
  }
  throw new WeatherError(body?.error?.message ?? FALLBACK)
}

export const findPlaces = async (q, signal) => (await get('/api/places', { q }, signal)).places

export const findPlaceAt = async ({ lat, lon }, signal) =>
  (await get('/api/places', { lat, lon }, signal)).places[0] ?? null

export const getWeather = ({ lat, lon }, signal) => get('/api/weather', { lat, lon }, signal)
