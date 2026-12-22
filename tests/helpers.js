import { vi } from 'vitest'

export const place = (name, extra = {}) => ({ name, state: null, country: 'GB', lat: name.length, lon: 1, ...extra })

export const weatherFor = (temp = 20, main = 'Clear', night = false) => ({
  timezone: 0,
  current: {
    time: 1700000000, temp, feelsLike: temp - 1, humidity: 50, wind: 5,
    sunrise: 1700000000, sunset: 1700030000,
    condition: { main, description: `${main.toLowerCase()} sky`, night }
  },
  forecast: []
})

/** Fake server: answers after a delay and honors cancelled requests, like a browser. */
export function fakeFetch(answer) {
  const mock = vi.fn((input, { signal } = {}) => new Promise((resolve, reject) => {
    const url = new URL(input, 'https://site.test')
    const { body, status = 200, delay = 0, fail } = answer(url)
    const timer = setTimeout(() => {
      if (fail) reject(new TypeError('Failed to fetch'))
      else resolve(new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }))
    }, delay)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  }))
  vi.stubGlobal('fetch', mock)
  return mock
}

/** Fake server that ignores cancellation, to prove late answers are still dropped. */
export function stubbornFetch(answer) {
  const inner = fakeFetch(answer)
  vi.stubGlobal('fetch', vi.fn((url) => inner(url)))
}
