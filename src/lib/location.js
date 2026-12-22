import { WeatherError } from './api'

const PERMISSION_DENIED = 1
const round = (value) => Math.round(value * 100) / 100

/** Asks the browser where the user is, rounded to about 1 km before it goes anywhere. */
export function currentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new WeatherError("This browser can't share your location. Search for a city instead."))
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: round(coords.latitude), lon: round(coords.longitude) }),
      ({ code }) => reject(new WeatherError(code === PERMISSION_DENIED
        ? 'Location access is blocked. Allow it in your browser settings, or search for a city.'
        : "Can't find your location. Try again, or search for a city.")),
      { timeout: 10000, maximumAge: 600000 }
    )
  })
}
