import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import App from '../src/App.vue'

it('renders the app title', () => {
  expect(mount(App).text()).toContain('Weather App')
})
