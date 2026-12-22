import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import SearchBox from '../src/components/SearchBox.vue'
import usePlaceSearch from '../src/composables/usePlaceSearch'
import useWeather from '../src/composables/useWeather'
import { fakeFetch, place, stubbornFetch, weatherFor } from './helpers'

const PARIS = [place('Paris', { state: 'Ile-de-France', country: 'FR' }), place('Paris', { state: 'Texas', country: 'US', lat: 33 })]
const wait = async (ms) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }
const queries = () => fetch.mock.calls.map(([url]) => new URL(url, 'https://site.test').searchParams.get('q'))

let scope
const run = (create) => (scope = effectScope()).run(create)

beforeEach(() => vi.useFakeTimers())
afterEach(() => { scope?.stop(); vi.useRealTimers(); vi.unstubAllGlobals() })

describe('typing in the search box', () => {
  it('never changes the typed text, so "new " + pause + "york" stays intact', async () => {
    fakeFetch(() => ({ body: { places: [] } }))
    const search = run(() => usePlaceSearch(() => {}))
    search.type('new ')
    await wait(1000)
    expect(search.query.value).toBe('new ')
    search.type('new york')
    await wait(1000)
    expect(search.query.value).toBe('new york')
    expect(queries()).toEqual(['new', 'new york'])
  })

  it('waits for a pause before searching', async () => {
    fakeFetch(() => ({ body: { places: PARIS } }))
    const search = run(() => usePlaceSearch(() => {}))
    for (const text of ['pa', 'par', 'pari', 'paris']) { search.type(text); await wait(100) }
    await wait(300)
    expect(queries()).toEqual(['paris'])
    expect(search.suggestions.value).toHaveLength(2)
  })

  it.each([['before the pause', 0], ['while the search is running', 350], ['after suggestions arrive', 1000]])(
    'sends one request when Enter is pressed %s', async (_, pause) => {
      fakeFetch(() => ({ body: { places: PARIS }, delay: 200 }))
      const picked = vi.fn()
      const search = run(() => usePlaceSearch(picked))
      search.type('paris')
      await wait(pause)
      search.submit()
      await wait(1000)
      expect(queries()).toEqual(['paris'])
      expect(picked).toHaveBeenCalledExactlyOnceWith(PARIS[0])
    })

  it('ignores blank searches', async () => {
    fakeFetch(() => ({ body: { places: [] } }))
    const search = run(() => usePlaceSearch(() => {}))
    search.type('   ')
    search.submit()
    await wait(1000)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('repeats "no places found" when Enter is pressed on an earlier search', async () => {
    fakeFetch(() => ({ body: { places: [] } }))
    const search = run(() => usePlaceSearch(() => {}))
    search.type('xyz'); await wait(500)
    search.type('xyzz'); await wait(50)
    search.type('xyz')
    search.submit(); await wait(10)
    expect(search.message.value).toBe('No places found for "xyz".')
  })

  it('drops a slow answer to older text', async () => {
    stubbornFetch((url) => url.searchParams.get('q') === 'lon'
      ? { body: { places: [place('Lonely')] }, delay: 2000 }
      : { body: { places: [place('London')] }, delay: 10 })
    const search = run(() => usePlaceSearch(() => {}))
    search.type('lon'); await wait(400)
    search.type('london'); await wait(3000)
    expect(search.suggestions.value.map((p) => p.name)).toEqual(['London'])
    expect(search.searching.value).toBe(false)
  })

  it.each([
    ['no match', { body: { places: [] } }, 'No places found for "xyz".'],
    ['offline', { fail: true }, "Can't connect. Check your internet connection and try again."],
    ['server message', { status: 502, body: { error: { message: 'Not responding.' } } }, 'Not responding.'],
    ['error without a message', { status: 502, body: '<html>Bad gateway</html>' }, 'Something went wrong. Try again in a moment.'],
    ['rate limit page', { status: 429, body: 'slow down' }, 'Too many requests right now. Try again in a minute.']
  ])('explains: %s', async (_, answer, text) => {
    fakeFetch(() => answer)
    const search = run(() => usePlaceSearch(() => {}))
    search.type('xyz')
    await wait(1000)
    expect(search.message.value).toBe(text)
    expect(search.searching.value).toBe(false)
  })
})

describe('loading weather', () => {
  it('always shows the place that was asked for last', async () => {
    stubbornFetch((url) => url.searchParams.get('lat') === '5' ? { body: weatherFor(1), delay: 900 } : { body: weatherFor(2), delay: 100 })
    const weather = run(useWeather)
    weather.showPlace(place('Paris'))
    weather.showPlace(place('London'))
    await wait(2000)
    expect(weather.shown.value.place.name).toBe('London')
    expect(weather.shown.value.weather.current.temp).toBe(2)
    expect(weather.loading.value).toBe(false)
  })

  it('keeps the old weather when a request fails, and can retry', async () => {
    let fail = false
    fakeFetch(() => fail ? { fail } : { body: weatherFor(7) })
    const weather = run(useWeather)
    weather.showPlace(place('Rome')); await wait(10)
    fail = true
    weather.showPlace(place('Oslo!')); await wait(10)
    expect(weather.error.value).toMatch(/Can't connect/)
    expect(weather.shown.value.place.name).toBe('Rome')
    fail = false
    weather.retry(); await wait(10)
    expect(weather.error.value).toBe('')
    expect(weather.shown.value.place.name).toBe('Oslo!')
  })
})

describe('SearchBox', () => {
  const open = async () => {
    fakeFetch(() => ({ body: { places: PARIS } }))
    const box = mount(SearchBox, { attachTo: document.body })
    const input = box.get('input')
    await input.trigger('focus')
    await input.setValue('paris')
    await wait(500)
    return { box, input }
  }

  it('tells Paris, France from Paris, Texas', async () => {
    const { box } = await open()
    expect(box.findAll('[role=option]').map((o) => o.text().replace(/\s+/g, ' '))).toEqual([
      expect.stringMatching(/Paris.*Ile-de-France, France/), expect.stringMatching(/Paris.*Texas, United States/)
    ])
    box.unmount()
  })

  it('works with arrow keys and Enter', async () => {
    const { box, input } = await open()
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe('place-option-1')
    await box.get('form').trigger('submit')
    expect(box.emitted('pick')).toEqual([[PARIS[1]]])
    expect(input.element.value).toBe('')
    expect(fetch).toHaveBeenCalledTimes(1)
    box.unmount()
  })

  it('works with a click, and Escape closes the list', async () => {
    const { box, input } = await open()
    await input.trigger('keydown', { key: 'Escape' })
    expect(box.find('[role=listbox]').exists()).toBe(false)
    await input.trigger('keydown', { key: 'ArrowDown' })
    await box.findAll('[role=option]')[1].trigger('click')
    expect(box.emitted('pick')).toEqual([[PARIS[1]]])
    box.unmount()
  })
})
