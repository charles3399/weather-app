import { onScopeDispose, ref, shallowRef } from 'vue'
import { getWeather } from '../lib/api'

/** The weather on screen. `shown` holds the place and its data together, so they always match. */
export default function useWeather() {
  const shown = shallowRef(null)
  const loading = ref(false)
  const error = ref('')

  let controller = null
  let requested = null

  const showPlace = async (place) => {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller

    requested = place
    loading.value = true
    error.value = ''

    try {
      const weather = await getWeather(place, signal)
      if (!signal.aborted) shown.value = { place, weather }
    } catch (failure) {
      if (!signal.aborted) error.value = failure.message
    } finally {
      if (!signal.aborted) loading.value = false
    }
  }

  const retry = () => requested && showPlace(requested)

  onScopeDispose(() => controller?.abort())

  return { shown, loading, error, showPlace, retry }
}
