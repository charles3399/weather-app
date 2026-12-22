# Weather App

Current weather and a 5-day forecast for any city, built with Vue and the
[OpenWeather](https://openweathermap.org/) API.

Live site: <https://weatherlang.netlify.app/>

- City suggestions as you type, or use your location
- The page color follows the weather and time of day
- °C and °F, remembered with your last city

## Setup

You need Node 22.13 or newer and a free
[OpenWeather API key](https://home.openweathermap.org/api_keys).

```bash
npm install
```

```bash
cp .env.example .env.local
```

Add your key to `.env.local`. Git ignores this file, so never put the key anywhere else.

```bash
npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app and its functions locally |
| `npm test` | Runs the tests |
| `npm run lint` | Checks the code |
| `npm run build` | Builds for production into `dist` |

## How it works

The browser never sees the API key. It calls two Netlify functions, which call OpenWeather:

| Address | Returns |
|---|---|
| `/api/places?q=paris` | Up to 5 matching places |
| `/api/places?lat=48.86&lon=2.35` | The place at a position |
| `/api/weather?lat=48.86&lon=2.35` | Current weather and forecast, in metric units |

- `netlify/functions`: the two functions; `netlify/lib`: what they share
- `src/components`: what you see
- `src/composables`: search and weather loading
- `src/lib`: weather colors and icons, units, times and forecast days

## Deploying to Netlify

Add `OPENWEATHER_API_KEY` under the site's environment variables, available to Functions, and
deploy again. `netlify.toml` holds the other settings.
