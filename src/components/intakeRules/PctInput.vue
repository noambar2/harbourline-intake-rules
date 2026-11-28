<script setup lang="ts">
// A percentage field: it shows "%" after the number while typing ("77%"), keeps digits only and
// caps at 100. The model is the number (null when empty).
import { nextTick } from 'vue'

const model = defineModel<number | null | undefined>()
defineProps<{ invalid?: boolean; placeholder?: string }>()

const show = (v: number | null | undefined) => (v == null || Number.isNaN(v) ? '' : `${v}%`)
function onInput(e: Event) {
  const el = e.target as HTMLInputElement
  const digits = el.value.replace(/\D/g, '').slice(0, 3)
  const n = digits === '' ? null : Math.min(100, Number(digits))
  model.value = n
  const text = show(n)
  el.value = text
  // Keep the caret before the "%".
  void nextTick(() => {
    const pos = Math.max(0, text.length - 1)
    el.setSelectionRange(pos, pos)
  })
}
</script>

<template>
  <input
    :value="show(model)"
    type="text"
    inputmode="numeric"
    dir="ltr"
    class="dv-input pct-input"
    :class="{ invalid }"
    :placeholder="placeholder ?? '0%'"
    @input="onInput"
  />
</template>

<style scoped>
/* Numbers read left to right; start-aligned like the other fields. */
.pct-input {
  text-align: left;
}
</style>
