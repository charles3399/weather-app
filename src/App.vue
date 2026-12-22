<script setup>
import { computed, ref, watchEffect } from 'vue'
import DailyForecast from './components/DailyForecast.vue'
import SearchBox from './components/SearchBox.vue'
import UnitToggle from './components/UnitToggle.vue'
import WeatherCard from './components/WeatherCard.vue'
import WeatherSkeleton from './components/WeatherSkeleton.vue'
import useWeather from './composables/useWeather'
import { conditionLook, DEFAULT_SKY } from './lib/conditions'
import { exampleCities, placeId } from './lib/places'
import { loadSaved, save } from './lib/saved'

const saved = loadSaved()
const { shown, loading, error, showPlace, showMyLocation, retry } = useWeather()
const unit = ref(saved.unit)

if (saved.place) showPlace(saved.place)

watchEffect(() => save({ place: shown.value?.place ?? saved.place, unit: unit.value }))

const sky = computed(() => shown.value ? conditionLook(shown.value.weather.current.condition).sky : DEFAULT_SKY)

watchEffect(() => {
  document.documentElement.style.setProperty('--sky', sky.value)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sky.value)
})
</script>

<template>
  <div class="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-6 lg:max-w-4xl">
    <header class="flex items-center justify-between gap-4">
      <h1 class="text-xl font-semibold">Weather App</h1>
      <UnitToggle v-model="unit" />
    </header>

    <SearchBox @pick="showPlace">
      <button
        type="button"
        aria-label="Use my location"
        title="Use my location"
        class="focus-ring size-11 shrink-0 cursor-pointer rounded-lg hover:bg-white/15"
        @click="showMyLocation"
      >
        <i class="fa-solid fa-location-crosshairs" aria-hidden="true"></i>
      </button>
    </SearchBox>

    <main class="flex-1" :aria-busy="loading">
      <p role="status" class="sr-only">{{ loading ? 'Loading weather' : '' }}</p>

      <div v-if="error" role="alert" class="mb-6 flex items-center justify-between gap-4 rounded-2xl bg-black/30 p-4">
        <p>{{ error }}</p>
        <button type="button" class="focus-ring min-h-11 shrink-0 cursor-pointer rounded-lg bg-white px-4 font-semibold text-slate-900" @click="retry">
          Try again
        </button>
      </div>

      <Transition name="fade" mode="out-in">
        <div v-if="shown" :key="placeId(shown.place)" :class="{ 'opacity-60': loading }" class="grid gap-6 transition-opacity lg:grid-cols-2 lg:items-start lg:gap-10">
          <WeatherCard :place="shown.place" :weather="shown.weather" :unit="unit" />
          <DailyForecast :weather="shown.weather" :unit="unit" />
        </div>
        <WeatherSkeleton v-else-if="loading" />
        <section v-else aria-labelledby="start-title">
          <h2 id="start-title" class="text-3xl font-semibold">What's the weather like?</h2>
          <p class="mt-2 text-slate-200">Search for a city, or start with one of these.</p>
          <ul class="mt-6 flex flex-wrap gap-3">
            <li v-for="city in exampleCities" :key="placeId(city)">
              <button type="button" class="focus-ring min-h-11 cursor-pointer rounded-xl bg-black/20 px-4 font-semibold hover:bg-black/30" @click="showPlace(city)">
                {{ city.name }}
              </button>
            </li>
          </ul>
        </section>
      </Transition>
    </main>

    <footer class="text-sm text-slate-200">
      Weather data by <a href="https://openweathermap.org/" target="_blank" rel="noopener" class="focus-ring rounded underline">OpenWeather</a>
    </footer>
  </div>
</template>
