<script setup>
import { computed, ref, watch } from 'vue'
import usePlaceSearch from '../composables/usePlaceSearch'
import { placeId, placeRegion } from '../lib/places'

const emit = defineEmits(['pick'])

const { query, suggestions, message, searching, type, pick, submit } =
  usePlaceSearch((place) => emit('pick', place))

const focused = ref(false)
const dismissed = ref(false)
const active = ref(-1)

const open = computed(() => focused.value && !dismissed.value && suggestions.value.length > 0)

watch(suggestions, () => { active.value = -1 })

const onInput = (event) => {
  dismissed.value = false
  type(event.target.value)
}

const move = (event, step) => {
  if (event.isComposing || !suggestions.value.length) return
  event.preventDefault()
  dismissed.value = false
  const count = suggestions.value.length
  active.value = active.value < 0 ? (step > 0 ? 0 : count - 1) : (active.value + step + count) % count
}

const onEscape = () => {
  dismissed.value = true
  active.value = -1
}

const onSubmit = () => {
  const chosen = open.value && suggestions.value[active.value]
  if (chosen) pick(chosen)
  else submit()
}
</script>

<template>
  <form role="search" class="relative" @submit.prevent="onSubmit">
    <label for="place-search" class="sr-only">Search for a city</label>
    <div class="flex min-h-12 items-center gap-3 rounded-xl bg-black/25 pl-4 pr-1 ring-1 ring-white/30 focus-within:ring-2 focus-within:ring-white">
      <i :class="searching ? 'fa-spinner motion-safe:animate-spin' : 'fa-magnifying-glass'" class="fa-solid" aria-hidden="true"></i>
      <input
        id="place-search"
        :value="query"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-controls="place-options"
        :aria-expanded="open"
        :aria-activedescendant="open && active >= 0 ? `place-option-${active}` : undefined"
        autocomplete="off"
        autocapitalize="words"
        spellcheck="false"
        enterkeyhint="search"
        placeholder="Search for a city"
        class="min-w-0 flex-1 bg-transparent py-3 text-base text-white outline-hidden placeholder:text-white/80"
        @input="onInput"
        @focus="focused = true"
        @blur="focused = false"
        @keydown.down="move($event, 1)"
        @keydown.up="move($event, -1)"
        @keydown.esc="onEscape"
      >
      <slot />
    </div>

    <ul
      v-if="open"
      id="place-options"
      role="listbox"
      aria-label="Matching places"
      class="absolute inset-x-0 top-full z-10 mt-2 overflow-hidden rounded-xl bg-white py-1 text-slate-900 shadow-xl"
    >
      <li
        v-for="(place, index) in suggestions"
        :id="`place-option-${index}`"
        :key="placeId(place)"
        role="option"
        :aria-selected="index === active"
        :class="index === active ? 'bg-slate-200' : 'hover:bg-slate-100'"
        class="cursor-pointer px-4 py-3"
        @pointerdown.prevent
        @click="pick(place)"
      >
        <span class="font-semibold">{{ place.name }}</span>
        <span class="sr-only">, </span>
        <span class="ml-2 text-sm text-slate-600">{{ placeRegion(place) }}</span>
      </li>
    </ul>

    <p role="status" class="mt-2 px-1 text-sm empty:hidden">{{ message }}</p>
  </form>
</template>
