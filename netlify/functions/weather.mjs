import { jsonHandler, openWeather, readCoordinates } from '../lib/openweather.mjs'

const condition = ([first]) => ({
  main: first.main,
  description: first.description,
  night: first.icon.endsWith('n')
})

// Always metric. The browser converts units, so switching needs no request.
export default jsonHandler({ cacheSeconds: 600, vary: ['lat', 'lon'] }, async (params) => {
  const query = { ...readCoordinates(params), units: 'metric' }
  const [now, forecast] = await Promise.all([
    openWeather('/data/2.5/weather', query),
    openWeather('/data/2.5/forecast', query)
  ])

  return {
    timezone: now.timezone,
    current: {
      time: now.dt,
      temp: now.main.temp,
      feelsLike: now.main.feels_like,
      humidity: now.main.humidity,
      wind: now.wind.speed,
      sunrise: now.sys.sunrise,
      sunset: now.sys.sunset,
      condition: condition(now.weather)
    },
    forecast: forecast.list.map((entry) => ({
      time: entry.dt,
      min: entry.main.temp_min,
      max: entry.main.temp_max,
      condition: condition(entry.weather)
    }))
  }
})

export const config = {
  path: '/api/weather',
  // Per visitor, per minute, so nobody can use up the OpenWeather quota.
  rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] }
}
