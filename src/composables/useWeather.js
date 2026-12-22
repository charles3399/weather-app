import { onScopeDispose, ref, shallowRef } from 'vue'
import { findPlaceAt, getWeather } from '../lib/api'
import { currentPosition } from '../lib/location'

/** The weather on screen. `shown` holds the place and its data together, so they always match. */
export default function useWeather() {
  const shown = shallowRef(null)
  const loading = ref(false)
  const error = ref('')

  let controller = null
  let lastRequest = null

  // Only the newest request may change what is on screen.
  const load = async (findPlace) => {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller

    lastRequest = findPlace
    loading.value = true
    error.value = ''

    try {
      const place = await findPlace(signal)
      if (signal.aborted) return
      const weather = await getWeather(place, signal)
      if (!signal.aborted) shown.value = { place, weather }
    } catch (failure) {
      if (!signal.aborted) error.value = failure.message
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  const showPlace = (place) => load(async () => place)

  const showMyLocation = () => load(async (signal) => {
    const position = await currentPosition()
    if (signal.aborted) return null
    // The name is a nicety: without it, the weather is still worth showing.
    const found = await findPlaceAt(position, signal).catch(() => null)
    return { name: 'Your location', state: null, country: null, ...found, ...position }
  })

  const retry = () => lastRequest && load(lastRequest)

  onScopeDispose(() => controller?.abort())

  return { shown, loading, error, showPlace, showMyLocation, retry }
}
