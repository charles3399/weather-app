/**
 * Page color and icon for every condition group OpenWeather can return.
 * Each entry is [day, night]. White text must stay readable on every color;
 * tests/look.test.js checks the contrast.
 */
const skies = {
  clear: ['#1d5fa8', '#10204a'],
  clouds: ['#4a5a70', '#252f40'],
  drizzle: ['#456078', '#1c2836'],
  rain: ['#3a5068', '#1c2836'],
  storm: ['#3d3a63', '#1f1c3b'],
  snow: ['#4a6685', '#2a3b55'],
  mist: ['#566170', '#2d333d'],
  dust: ['#7a5326', '#40301c'],
  wind: ['#3f4a4f', '#23292c']
}

const conditions = {
  Clear: ['clear', 'fa-sun', 'fa-moon'],
  Clouds: ['clouds', 'fa-cloud', 'fa-cloud'],
  Drizzle: ['drizzle', 'fa-cloud-rain', 'fa-cloud-moon-rain'],
  Rain: ['rain', 'fa-cloud-showers-heavy', 'fa-cloud-showers-heavy'],
  Thunderstorm: ['storm', 'fa-cloud-bolt', 'fa-cloud-bolt'],
  Snow: ['snow', 'fa-snowflake', 'fa-snowflake'],
  Mist: ['mist', 'fa-smog', 'fa-smog'],
  Fog: ['mist', 'fa-smog', 'fa-smog'],
  Haze: ['mist', 'fa-smog', 'fa-smog'],
  Smoke: ['mist', 'fa-smog', 'fa-smog'],
  Dust: ['dust', 'fa-wind', 'fa-wind'],
  Sand: ['dust', 'fa-wind', 'fa-wind'],
  Ash: ['dust', 'fa-volcano', 'fa-volcano'],
  Squall: ['wind', 'fa-wind', 'fa-wind'],
  Tornado: ['wind', 'fa-tornado', 'fa-tornado']
}

export const DEFAULT_SKY = skies.clear[0]

export function conditionLook({ main, night }) {
  // An unknown condition gets a neutral cloud rather than a misleading sun.
  const [sky, dayIcon, nightIcon] = conditions[main] ?? conditions.Clouds
  return { sky: skies[sky][night ? 1 : 0], icon: night ? nightIcon : dayIcon }
}
