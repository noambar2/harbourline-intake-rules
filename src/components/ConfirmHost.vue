<script setup lang="ts">
// The app's delete confirmation (see stores/confirm): a small popover by the pressed button —
// the question with "Delete" / "Cancel" — over everything, drawers included. Below the button, or
// above it when there's no room; Esc or a click outside cancels.
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { answer, confirmState } from '@/stores/confirm'
import '@/components/intakeRules/intakeRules.css'

const pop = ref<HTMLElement | null>(null)
const pos = ref<{ top: number; left: number }>({ top: -9999, left: -9999 })

// The page is zoomed (html { zoom }), so viewport pixels are divided by it for fixed positions.
const zoom = () => parseFloat(getComputedStyle(document.documentElement).zoom || '1') || 1
watch(
  () => confirmState.pending,
  async (p) => {
    if (!p) return
    pos.value = { top: -9999, left: -9999 }
    await nextTick()
    const el = pop.value
    if (!el) return
    const z = zoom()
    const w = el.offsetWidth
    const h = el.offsetHeight
    const vw = window.innerWidth / z
    const vh = window.innerHeight / z
    const a = p.anchor
    if (!a) {
      pos.value = { top: vh / 2 - h / 2, left: vw / 2 - w / 2 }
    } else {
      const r = { top: a.top / z, bottom: a.bottom / z, left: a.left / z, right: a.right / z }
      // Lined up with the button's outer edge: its left edge for a button on the left half of the
      // screen, its right edge otherwise; then kept on screen.
      const onLeft = (r.left + r.right) / 2 < vw / 2
      const left = Math.min(Math.max(8, onLeft ? r.left : r.right - w), vw - w - 8)
      const below = r.bottom + 6
      const top = below + h > vh - 8 ? r.top - h - 6 : below
      pos.value = { top: Math.max(8, top), left }
    }
    el.querySelector<HTMLButtonElement>('.cp-del')?.focus()
  },
)

const onKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && confirmState.pending) answer(false)
}
const onDown = (e: PointerEvent) => {
  if (confirmState.pending && pop.value && !pop.value.contains(e.target as Node)) answer(false)
}
onMounted(() => {
  document.addEventListener('keydown', onKey)
  document.addEventListener('pointerdown', onDown, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey)
  document.removeEventListener('pointerdown', onDown, true)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="confirmState.pending"
      ref="pop"
      class="confirm-pop confirm-top"
      role="alertdialog"
      aria-modal="false"
      :aria-label="confirmState.pending.title"
      :style="{ top: `${pos.top}px`, left: `${pos.left}px` }"
    >
      <span class="cp-q">{{ confirmState.pending.title }}</span>
      <div class="cp-acts">
        <button type="button" class="btn dv-btn-danger cp-btn cp-del" @click="answer(true)">Delete</button>
        <button type="button" class="btn btn-soft cp-btn" @click="answer(false)">Cancel</button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.confirm-pop {
  position: fixed;
  z-index: 80;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 460px;
  padding: 8px 10px 8px 12px;
  border-radius: 8px;
  background: #fff;
  box-shadow: 0 4px 16px rgba(7, 25, 56, 0.16);
}
.cp-q {
  font-size: 13px;
  color: var(--c-text);
}
.cp-acts {
  flex-shrink: 0;
  display: flex;
  gap: 6px;
}
.cp-btn {
  height: 28px;
  padding: 0 12px;
  font-size: 13px;
}
</style>
