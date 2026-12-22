<script setup>
const unit = defineModel({ type: String, required: true })
const units = [['C', 'Celsius'], ['F', 'Fahrenheit']]
</script>

<template>
  <div role="group" aria-label="Temperature unit" class="flex rounded-xl bg-black/25 p-1">
    <button
      v-for="[value, name] in units"
      :key="value"
      type="button"
      :aria-label="name"
      :aria-pressed="unit === value"
      :class="unit === value ? 'bg-white text-slate-900' : 'text-white hover:bg-white/15'"
      class="focus-ring min-h-10 min-w-11 cursor-pointer rounded-lg font-semibold"
      @click="unit = value"
    >
      °{{ value }}
    </button>
  </div>
</template>
