import { onScopeDispose, ref } from 'vue'
import { findPlaces } from '../lib/api'

const DEBOUNCE_MS = 300
const MIN_LENGTH = 2

/**
 * City suggestions for a search box. `query` is exactly what the user typed;
 * only the text sent to the server is trimmed.
 */
export default function usePlaceSearch(onPick) {
  const query = ref('')
  const suggestions = ref([])
  const message = ref('')
  const searching = ref(false)

  let timer = null
  let latest = null

  const cancel = () => {
    clearTimeout(timer)
    latest?.controller.abort()
    latest = null
    searching.value = false
  }

  const describe = (term, places) => {
    message.value = places.length ? '' : `No places found for "${term}".`
  }

  // Resolves to the matches, or null if the search failed or was replaced.
  // Asking again for the same text reuses the request that is already running.
  const search = (term) => {
    if (latest?.term === term) return latest.promise
    cancel()

    const controller = new AbortController()
    const { signal } = controller
    searching.value = true

    const run = async () => {
      try {
        const places = await findPlaces(term, signal)
        if (signal.aborted) return null
        suggestions.value = places
        describe(term, places)
        return places
      } catch (error) {
        if (signal.aborted) return null
        latest = null
        suggestions.value = []
        message.value = error.message
        return null
      } finally {
        if (!signal.aborted) searching.value = false
      }
    }

    latest = { term, controller, promise: run() }
    return latest.promise
  }

  const type = (text) => {
    query.value = text
    message.value = ''
    clearTimeout(timer)

    const term = text.trim()
    if (term === latest?.term) return
    if (term.length < MIN_LENGTH) {
      cancel()
      suggestions.value = []
      return
    }
    timer = setTimeout(() => search(term), DEBOUNCE_MS)
  }

  const clear = () => {
    cancel()
    query.value = ''
    suggestions.value = []
    message.value = ''
  }

  const pick = (place) => {
    clear()
    onPick(place)
  }

  const submit = async () => {
    clearTimeout(timer)
    const term = query.value.trim()
    if (!term) return
    const places = await search(term)
    if (!places) return
    describe(term, places)
    if (places.length) pick(places[0])
  }

  onScopeDispose(cancel)

  return { query, suggestions, message, searching, type, pick, submit, clear }
}
