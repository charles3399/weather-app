import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../src/App.vue'
import SearchBox from '../src/components/SearchBox.vue'
import { fakeFetch, place, weatherFor } from './helpers'

const wait = async (ms) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }
const button = (app, text) => app.findAll('button').find((b) => b.text() === text)

let app
beforeEach(() => vi.useFakeTimers())
afterEach(() => { app?.unmount(); localStorage.clear(); vi.useRealTimers(); vi.unstubAllGlobals() })

it('goes from an example city to its weather, with a loading outline', async () => {
  fakeFetch(() => ({ body: weatherFor(5.9, 'Rain'), delay: 100 }))
  app = mount(App)
  expect(app.text()).toContain("What's the weather like?")
  await button(app, 'Tokyo').trigger('click')
  expect(app.get('main').attributes('aria-busy')).toBe('true')
  expect(app.find('[aria-hidden=true].motion-safe\\:animate-pulse').exists()).toBe(true)
  await wait(200)
  expect(app.text()).toContain('Tokyo')
  expect(app.text()).toContain('6°')
  expect(app.text()).toContain('Rain sky')
  expect(document.documentElement.style.getPropertyValue('--sky')).toBe('#3a5068')
})

it('switches units instantly, with no request and an empty search box', async () => {
  fakeFetch(() => ({ body: weatherFor(10) }))
  app = mount(App)
  await button(app, 'London').trigger('click')
  await wait(10)
  expect(app.get('input').element.value).toBe('')
  await button(app, '°F').trigger('click')
  expect(app.text()).toContain('50°')
  expect(app.text()).toContain('mph')
  expect(button(app, '°F').attributes('aria-pressed')).toBe('true')
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('explains a failure and recovers with "Try again"', async () => {
  let fail = true
  fakeFetch(() => fail ? { fail } : { body: weatherFor(3) })
  app = mount(App)
  await button(app, 'Cairo').trigger('click')
  await wait(10)
  expect(app.get('[role=alert]').text()).toContain("Can't connect")
  fail = false
  await button(app, 'Try again').trigger('click')
  await wait(10)
  expect(app.find('[role=alert]').exists()).toBe(false)
  expect(app.text()).toContain('3°')
})

describe('saved search', () => {
  it('reopens with the last place and unit', async () => {
    fakeFetch(() => ({ body: weatherFor(10) }))
    app = mount(App)
    await button(app, 'Sydney').trigger('click')
    await wait(10)
    await button(app, '°F').trigger('click')
    app.unmount()

    app = mount(App)
    await wait(10)
    expect(app.text()).toContain('Sydney')
    expect(app.text()).toContain('50°')
  })

  it.each(['not json', 'null', '{"place":{"name":"X"},"unit":"K"}', '[]'])('ignores damaged data: %s', async (data) => {
    fakeFetch(() => ({ body: weatherFor() }))
    localStorage.setItem('weather-app', data)
    app = mount(App)
    await wait(10)
    expect(app.text()).toContain("What's the weather like?")
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps the saved place when reopening offline', async () => {
    const oslo = { name: 'Oslo', state: null, country: 'NO', lat: 59.91, lon: 10.75 }
    localStorage.setItem('weather-app', JSON.stringify({ place: oslo, unit: 'C' }))
    fakeFetch(() => ({ fail: true }))
    app = mount(App)
    await wait(10)
    expect(app.get('[role=alert]').text()).toContain("Can't connect")
    expect(JSON.parse(localStorage.getItem('weather-app')).place).toEqual(oslo)
  })
})

describe('use my location', () => {
  const locate = (answer) => {
    const getCurrentPosition = vi.fn(answer)
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition } })
    return getCurrentPosition
  }
  afterEach(() => { delete navigator.geolocation })
  const click = () => app.get('[aria-label="Use my location"]').trigger('click')
  const urls = () => fetch.mock.calls.map(([url]) => url)

  it('asks only when clicked, and sends a rounded position', async () => {
    const ask = locate((ok) => ok({ coords: { latitude: 48.858844, longitude: 2.294351 } }))
    fakeFetch((url) => ({ body: url.pathname === '/api/places' ? { places: [{ name: 'Paris', state: null, country: 'FR', lat: 48.85, lon: 2.35 }] } : weatherFor(8) }))
    app = mount(App)
    expect(ask).not.toHaveBeenCalled()
    await click()
    await wait(10)
    expect(app.text()).toContain('Paris')
    expect(urls()).toEqual(['/api/places?lat=48.86&lon=2.29', '/api/weather?lat=48.86&lon=2.29'])
  })

  it('still shows the weather when the place has no name', async () => {
    locate((ok) => ok({ coords: { latitude: 0, longitude: 0 } }))
    fakeFetch((url) => url.pathname === '/api/places' ? { status: 502, body: 'x' } : { body: weatherFor(28) })
    app = mount(App)
    await click()
    await wait(10)
    expect(app.text()).toContain('Your location')
    expect(app.text()).toContain('28°')
  })

  it.each([[1, 'Location access is blocked'], [2, "Can't find your location"], [3, "Can't find your location"]])(
    'explains error code %i', async (code, text) => {
      locate((_, fail) => fail({ code }))
      fakeFetch(() => ({ body: weatherFor() }))
      app = mount(App)
      await click()
      await wait(10)
      expect(app.get('[role=alert]').text()).toContain(text)
      expect(fetch).not.toHaveBeenCalled()
    })

  it('says so when the browser has no location support', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined })
    app = mount(App)
    await click()
    await wait(10)
    expect(app.get('[role=alert]').text()).toContain("can't share your location")
  })

  it('does not replace a city picked while the permission question is open', async () => {
    let answer
    locate((ok) => { answer = ok })
    fakeFetch(() => ({ body: weatherFor(1) }))
    app = mount(App)
    await click()
    app.getComponent(SearchBox).vm.$emit('pick', place('Leeds'))
    answer({ coords: { latitude: 1, longitude: 1 } })
    await wait(50)
    expect(app.text()).toContain('Leeds')
    expect(urls()).toEqual(['/api/weather?lat=5&lon=1'])
  })
})
