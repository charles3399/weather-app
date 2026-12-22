<script setup>
import { computed } from 'vue'
import { conditionLook } from '../lib/conditions'
import { dailyForecast } from '../lib/forecast'
import { sentence, temperature } from '../lib/format'

const props = defineProps({
  weather: { type: Object, required: true },
  unit: { type: String, required: true }
})

const days = computed(() => {
  const list = dailyForecast(props.weather)
  const lowest = Math.min(...list.map((day) => day.min))
  const span = Math.max(...list.map((day) => day.max)) - lowest || 1
  return list.map((day) => ({
    ...day,
    icon: conditionLook(day.condition).icon,
    bar: {
      left: `${((day.min - lowest) / span) * 100}%`,
      right: `${100 - ((day.max - lowest) / span) * 100}%`
    }
  }))
})
</script>

<template>
  <section v-if="days.length" aria-labelledby="forecast-title" class="rounded-2xl bg-black/20 p-5">
    <h3 id="forecast-title" class="mb-2 font-semibold">Next days</h3>
    <ul>
      <li v-for="day in days" :key="day.day" class="grid min-h-11 grid-cols-[6.5rem_1.5rem_2.25rem_1fr_2.25rem] items-center gap-2">
        <span>{{ day.label }}</span>
        <i :class="day.icon" class="fa-solid text-center" aria-hidden="true"></i>
        <span class="sr-only">{{ sentence(day.condition.description) }}.</span>
        <span class="text-right text-slate-200"><span class="sr-only">Low </span>{{ temperature(day.min, unit) }}</span>
        <span class="relative h-1.5 rounded-full bg-white/20" aria-hidden="true">
          <span class="absolute inset-y-0 min-w-1.5 rounded-full bg-amber-300" :style="day.bar"></span>
        </span>
        <span class="text-right font-semibold"><span class="sr-only">High </span>{{ temperature(day.max, unit) }}</span>
      </li>
    </ul>
  </section>
</template>
