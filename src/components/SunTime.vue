<script setup>
defineProps({
  rising: Boolean,
  time: { type: String, required: true }
})
</script>

<template>
  <div class="flex items-center gap-3">
    <svg viewBox="0 0 24 24" class="size-6 shrink-0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M2 20h20M7 20a5 5 0 0 1 10 0M12 3v7" />
      <path :d="rising ? 'm9 6 3-3 3 3' : 'm9 7 3 3 3-3'" />
    </svg>
    <div>
      <dt class="text-sm text-slate-200">{{ rising ? 'Sunrise' : 'Sunset' }}</dt>
      <dd class="font-semibold">{{ time }}</dd>
    </div>
  </div>
</template>
