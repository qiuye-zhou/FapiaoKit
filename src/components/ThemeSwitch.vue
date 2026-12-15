<script setup lang="ts">
import { useTheme, type ThemeMode } from '@/composables/useTheme'

const { mode, setMode } = useTheme()

const OPTIONS: Array<{ value: ThemeMode; label: string }> = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '自动' },
]
</script>

<template>
  <div class="segmented" role="radiogroup" aria-label="外观">
    <button
      v-for="opt in OPTIONS"
      :key="opt.value"
      type="button"
      role="radio"
      :aria-checked="mode === opt.value"
      :class="{ active: mode === opt.value }"
      @click="setMode(opt.value)"
    >
      {{ opt.label }}
    </button>
  </div>
</template>

<style scoped>
.segmented {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  background: var(--bg-subtle);
  border: 1px solid var(--border-softer);
  border-radius: 9px;
}
.segmented button {
  border: none;
  background: transparent;
  color: var(--text-2);
  font-size: 12px;
  line-height: 1;
  padding: 6px 13px;
  border-radius: 7px;
  white-space: nowrap;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    box-shadow 0.18s ease;
}
.segmented button:hover {
  color: var(--text-1);
}
.segmented button.active {
  background: var(--segment-active-bg);
  color: var(--text-1);
  font-weight: 600;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.12),
    0 0 0 0.5px rgba(0, 0, 0, 0.06);
}
</style>
