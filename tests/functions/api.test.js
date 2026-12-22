// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import places from '../../netlify/functions/places.mjs'
import weather from '../../netlify/functions/weather.mjs'

const KEY = 'test-only-secret'
const call = (handler, path, init) => handler(new Request(`https://site.test${path}`, init))
const reply = (body, status = 200) => async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status })
const requested = () => fetch.mock.calls.map(([url]) => new URL(url))

const now = {
  dt: 1700000000, timezone: 32400,
  main: { temp: 5.9, feels_like: 2.7, humidity: 41, temp_min: 4, temp_max: 7 },
  wind: { speed: 3.2 }, sys: { sunrise: 1, sunset: 2 },
  weather: [{ main: 'Clear', description: 'clear sky', icon: '01n' }]
}
const forecast = {
  list: [{ dt: 1700010000, main: { temp_min: 3, temp_max: 6 }, weather: [{ main: 'Rain', description: 'light rain', icon: '10d' }] }]
}

beforeEach(() => {
  vi.stubEnv('OPENWEATHER_API_KEY', KEY)
  vi.stubGlobal('fetch', vi.fn())
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('/api/weather', () => {
  it('combines current weather and forecast, in metric', async () => {
    fetch.mockImplementation(async (url) => Response.json(url.pathname.endsWith('forecast') ? forecast : now))
    const response = await call(weather, '/api/weather?lat=35.68951&lon=139.69171')
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.current).toMatchObject({ temp: 5.9, humidity: 41, wind: 3.2, condition: { main: 'Clear', night: true } })
    expect(body.forecast).toEqual([
      { time: 1700010000, min: 3, max: 6, condition: { main: 'Rain', description: 'light rain', night: false } }
    ])
    for (const url of requested()) {
      expect(url.searchParams.get('units')).toBe('metric')
      expect(url.searchParams.get('lat')).toBe('35.69')
      expect(url.searchParams.get('lon')).toBe('139.69')
    }
    expect(response.headers.get('Netlify-CDN-Cache-Control')).toBe('public, max-age=600')
  })

  it.each(['', '?lat=1', '?lat=&lon=', '?lat=abc&lon=1', '?lat=91&lon=1', '?lat=1&lon=181', '?lat=Infinity&lon=1'])(
    'rejects bad coordinates "%s" without calling OpenWeather', async (query) => {
      const response = await call(weather, `/api/weather${query}`)
      expect(response.status).toBe(400)
      expect(fetch).not.toHaveBeenCalled()
    })
})

describe('/api/places', () => {
  const paris = { name: 'Paris', country: 'FR', state: 'Ile-de-France', lat: 48.8588897, lon: 2.3200410217, local_names: {} }

  it('returns trimmed, de-duplicated matches', async () => {
    fetch.mockImplementation(reply([paris, { ...paris, lat: 48.85 }, { name: 'Paris', country: 'US', state: 'Texas', lat: 33.66, lon: -95.55 }]))
    const response = await call(places, '/api/places?q=%20Paris%20')
    expect((await response.json()).places).toEqual([
      { name: 'Paris', state: 'Ile-de-France', country: 'FR', lat: 48.86, lon: 2.32 },
      { name: 'Paris', state: 'Texas', country: 'US', lat: 33.66, lon: -95.55 }
    ])
    expect(requested()[0].searchParams.get('q')).toBe('Paris')
  })

  it('keeps special characters inside the search text', async () => {
    fetch.mockImplementation(reply([]))
    await call(places, `/api/places?q=${encodeURIComponent('a&appid=x#b')}`)
    expect(requested()[0].searchParams.get('q')).toBe('a&appid=x#b')
    expect(requested()[0].searchParams.getAll('appid')).toEqual([KEY])
  })

  it('looks up a place name from coordinates', async () => {
    fetch.mockImplementation(reply([paris]))
    const response = await call(places, '/api/places?lat=48.8588&lon=2.32')
    expect((await response.json()).places[0].name).toBe('Paris')
    expect(requested()[0].pathname).toBe('/geo/1.0/reverse')
  })

  it.each(['?q=', '?q=%20%20', `?q=${'a'.repeat(101)}`])('rejects "%s"', async (query) => {
    expect((await call(places, `/api/places${query}`)).status).toBe(400)
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('failures', () => {
  const leaky = { cod: 401, message: `Invalid API key ${KEY}` }
  it.each([
    ['401', reply(leaky, 401), 500, 'config'],
    ['404', reply(leaky, 404), 404, 'not_found'],
    ['429', reply(leaky, 429), 503, 'busy'],
    ['500', reply(leaky, 500), 502, 'upstream'],
    ['502 with HTML', reply('<html>', 502), 502, 'upstream'],
    ['200 with HTML', reply('<html>'), 502, 'upstream'],
    ['200 with an unexpected shape', reply({}), 500, 'internal'],
    ['network failure', async () => { throw new TypeError(`fetch failed ?appid=${KEY}`) }, 502, 'upstream']
  ])('%s gives a clean error that is not cached and has no key', async (_, upstream, status, code) => {
    for (const [handler, path] of [[weather, '/api/weather?lat=1&lon=1'], [places, '/api/places?q=x']]) {
      fetch.mockImplementation(upstream)
      const response = await call(handler, path)
      const text = await response.text()
      expect(response.status).toBe(status)
      expect(JSON.parse(text).error.code).toBe(code)
      expect(response.headers.get('Cache-Control')).toBe('no-store')
      expect(text + JSON.stringify([...response.headers])).not.toContain(KEY)
    }
    expect(JSON.stringify(console.error.mock.calls)).not.toContain(KEY)
  })

  it('explains a missing key without calling OpenWeather', async () => {
    vi.stubEnv('OPENWEATHER_API_KEY', '')
    const response = await call(weather, '/api/weather?lat=1&lon=1')
    expect((await response.json()).error.code).toBe('config')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('only accepts GET', async () => {
    expect((await call(places, '/api/places?q=x', { method: 'POST' })).status).toBe(405)
  })
})
