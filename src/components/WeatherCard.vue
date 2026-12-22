<script setup>
import { computed } from 'vue'
import SunTime from './SunTime.vue'
import { conditionLook } from '../lib/conditions'
import { localTime, sentence, temperature, windSpeed } from '../lib/format'
import { placeRegion } from '../lib/places'

const props = defineProps({
  place: { type: Object, required: true },
  weather: { type: Object, required: true },
  unit: { type: String, required: true }
})

const now = computed(() => props.weather.current)
const icon = computed(() => conditionLook(now.value.condition).icon)
</script>

<template>
  <section :aria-label="`Current weather in ${place.name}`">
    <h2 class="text-2xl font-semibold wrap-break-word">{{ place.name }}</h2>
    <p class="text-slate-200">{{ placeRegion(place) }}</p>

    <div class="my-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p class="text-8xl leading-none font-semibold">{{ temperature(now.temp, unit) }}</p>
      <div class="ml-auto text-right">
        <p class="text-xl font-semibold">
          <i :class="icon" class="fa-solid mr-2" aria-hidden="true"></i>{{ sentence(now.condition.description) }}
        </p>
        <p class="text-slate-200">Feels like {{ temperature(now.feelsLike, unit) }}</p>
      </div>
    </div>

    <dl class="grid grid-cols-2 gap-x-4 gap-y-5 rounded-2xl bg-black/20 p-5">
      <SunTime rising :time="localTime(now.sunrise, weather.timezone)" />
      <SunTime :time="localTime(now.sunset, weather.timezone)" />
      <div class="flex items-center gap-3">
        <i class="fa-solid fa-droplet w-6 text-center text-lg" aria-hidden="true"></i>
        <div>
          <dt class="text-sm text-slate-200">Humidity</dt>
          <dd class="font-semibold">{{ Math.round(now.humidity) }}%</dd>
        </div>
      </div>
      <div class="flex items-center gap-3">
        <i class="fa-solid fa-wind w-6 text-center text-lg" aria-hidden="true"></i>
        <div>
          <dt class="text-sm text-slate-200">Wind</dt>
          <dd class="font-semibold">{{ windSpeed(now.wind, unit) }}</dd>
        </div>
      </div>
    </dl>
  </section>
</template>
