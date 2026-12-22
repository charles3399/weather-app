const KEY = 'weather-app'

const isPlace = (place) =>
  typeof place?.name === 'string' && Number.isFinite(place.lat) && Number.isFinite(place.lon)

/** The last place and unit, kept only in this browser. Works without storage too. */
export function loadSaved() {
  try {
    const { place, unit } = JSON.parse(localStorage.getItem(KEY)) ?? {}
    return { place: isPlace(place) ? place : null, unit: unit === 'F' ? 'F' : 'C' }
  } catch {
    return { place: null, unit: 'C' }
  }
}

export function save(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // Storage is full or blocked. The app works without it.
  }
}
