const BASE_URL = 'https://api.openweathermap.org'
const TIMEOUT_MS = 8000

/** An error whose message is safe to show to the browser. */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const unavailable = () =>
  new ApiError(502, 'upstream', 'The weather service is not responding. Try again in a moment.')

/**
 * Calls OpenWeather with the server-side key. Errors never include the request
 * URL, because the URL contains the key.
 */
export async function openWeather(path, params) {
  const key = process.env.OPENWEATHER_API_KEY
  if (!key) {
    console.error('OPENWEATHER_API_KEY is not set')
    throw new ApiError(500, 'config', 'The weather service is not set up yet.')
  }

  const url = new URL(path, BASE_URL)
  url.search = new URLSearchParams({ ...params, appid: key })

  let response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch (error) {
    console.error(`OpenWeather ${path} failed: ${error.name}`)
    throw unavailable()
  }

  if (!response.ok) {
    console.error(`OpenWeather ${path} returned ${response.status}`)
    if (response.status === 401) {
      console.error('OpenWeather rejected OPENWEATHER_API_KEY. A new key can take a while to start working.')
      throw new ApiError(500, 'config', 'The weather service is not set up correctly.')
    }
    if (response.status === 404) {
      throw new ApiError(404, 'not_found', 'No weather found for that place.')
    }
    if (response.status === 429) {
      throw new ApiError(503, 'busy', 'Too many requests right now. Try again in a minute.')
    }
    throw unavailable()
  }

  try {
    return await response.json()
  } catch {
    console.error(`OpenWeather ${path} returned invalid JSON`)
    throw unavailable()
  }
}

/**
 * Reads lat/lon from the query string. Two decimals is about 1 km: precise
 * enough for weather, kinder to privacy, and it lets nearby requests share a
 * cached answer.
 */
export function readCoordinates(searchParams) {
  const read = (name, limit) => {
    const raw = searchParams.get(name)?.trim()
    const value = Number(raw)
    if (!raw || !Number.isFinite(value) || Math.abs(value) > limit) {
      throw new ApiError(400, 'bad_request', `"${name}" must be a number from -${limit} to ${limit}.`)
    }
    return Math.round(value * 100) / 100
  }
  return { lat: read('lat', 90), lon: read('lon', 180) }
}

/** Wraps a handler with JSON output, CDN caching and safe error responses. */
export function jsonHandler({ cacheSeconds, vary }, load) {
  return async (request) => {
    try {
      if (request.method !== 'GET') {
        throw new ApiError(405, 'bad_request', 'Only GET requests are supported.')
      }
      const data = await load(new URL(request.url).searchParams)
      return Response.json(data, {
        headers: {
          'Cache-Control': 'public, max-age=0, must-revalidate',
          'Netlify-CDN-Cache-Control': `public, max-age=${cacheSeconds}`,
          'Netlify-Vary': `query=${vary.join('|')}`
        }
      })
    } catch (error) {
      const known = error instanceof ApiError
      if (!known) console.error(`Unexpected ${error.name} in function`)
      return Response.json(
        {
          error: {
            code: known ? error.code : 'internal',
            message: known ? error.message : 'Something went wrong. Try again.'
          }
        },
        { status: known ? error.status : 500, headers: { 'Cache-Control': 'no-store' } }
      )
    }
  }
}
