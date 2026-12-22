import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import App from '../src/App.vue'
import { fakeFetch, weatherFor } from './helpers'

const wait = async (ms) => { await vi.advanceTimersByTimeAsync(ms); await flushPromises() }
const button = (app, text) => app.findAll('button').find((b) => b.text() === text)

let app
beforeEach(() => vi.useFakeTimers())
afterEach(() => { app?.unmount(); vi.useRealTimers(); vi.unstubAllGlobals() })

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
