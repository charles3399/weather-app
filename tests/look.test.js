import { describe, expect, it } from 'vitest'
import { conditionLook } from '../src/lib/conditions'
import { localTime, sentence, temperature, windSpeed } from '../src/lib/format'
import { placeRegion } from '../src/lib/places'

const ALL = ['Clear', 'Clouds', 'Drizzle', 'Rain', 'Thunderstorm', 'Snow', 'Mist', 'Smoke', 'Haze', 'Dust', 'Fog', 'Sand', 'Ash', 'Squall', 'Tornado']
const every = ALL.flatMap((main) => [false, true].map((night) => ({ main, night })))

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (top, alpha, under) => top.map((c, i) => c * alpha + under[i] * (1 - alpha))
const luminance = (color) => {
  const [r, g, b] = color.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('weather look', () => {
  it.each(every)('$main (night: $night) keeps text readable', (condition) => {
    const sky = rgb(conditionLook(condition).sky)
    const field = mix([0, 0, 0], 0.25, sky)
    const white = [255, 255, 255]
    expect(contrast(white, sky)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(rgb('#e2e8f0'), sky)).toBeGreaterThanOrEqual(4.5) // slate-200, secondary text
    expect(contrast(mix(white, 0.8, field), field)).toBeGreaterThanOrEqual(4.5) // search placeholder
  })

  it('only shows a sun for clear daytime weather', () => {
    const sunny = every.filter((condition) => conditionLook(condition).icon === 'fa-sun')
    expect(sunny).toEqual([{ main: 'Clear', night: false }])
    expect(conditionLook({ main: 'Something new', night: false }).icon).toBe('fa-cloud')
  })
})

describe('formatting', () => {
  it('shows whole degrees and converts units', () => {
    expect(temperature(5.9, 'C')).toBe('6°')
    expect(temperature(5.9, 'F')).toBe('43°')
    expect(temperature(-0.4, 'C')).toBe('0°')
    expect(temperature(-40, 'F')).toBe('-40°')
    expect(windSpeed(10, 'C')).toBe('36 km/h')
    expect(windSpeed(10, 'F')).toBe('22 mph')
  })

  it("uses the place's own clock", () => {
    const time = (...args) => localTime(...args).replace(/\s/g, ' ')
    expect(time(1797889620, 32400)).toBe('6:47 AM')
    expect(time(1797889620, 0)).toBe('9:47 PM')
    expect(time(0, 32400)).toBe('None today')
  })

  it('writes readable labels', () => {
    expect(sentence('clear sky')).toBe('Clear sky')
    expect(placeRegion({ name: 'New York', state: 'New York', country: 'US' })).toBe('United States')
    expect(placeRegion({ name: 'Paris', state: 'Texas', country: 'US' })).toBe('Texas, United States')
  })
})
