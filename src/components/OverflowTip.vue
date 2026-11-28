<script setup lang="ts">
// One tooltip for the whole app: hovering any text that is cut off with "…" shows its full text
// (only when it really is truncated), and hovering an icon-only button shows its name (its
// aria-label or title; the native title tooltip is suppressed so it doesn't show twice). An element
// can supply its own tooltip text with data-tip, or opt out with data-no-tip.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const text = ref('')
const pos = ref({ x: 0, y: 0, below: true })
let current: HTMLElement | null = null

// An icon-only button (no visible text) with a name.
function iconButton(start: EventTarget | null): HTMLElement | null {
  const el = start instanceof Element ? start.closest<HTMLElement>('button, a, [role="button"]') : null
  if (!el || el.closest('[data-no-tip]') || el.innerText.trim()) return null
  const title = el.getAttribute('title')
  if (title) {
    el.dataset.tipTitle = title
    el.removeAttribute('title')
  }
  return el.getAttribute('aria-label') || el.dataset.tipTitle ? el : null
}
const iconLabel = (el: HTMLElement) => el.dataset.tip ?? el.dataset.tipTitle ?? el.getAttribute('aria-label') ?? ''

function truncatedEl(start: EventTarget | null): HTMLElement | null {
  let el = start instanceof HTMLElement ? start : null
  for (let i = 0; el && i < 4; i++, el = el.parentElement) {
    if (el.closest('[data-no-tip]')) return null
    const cs = getComputedStyle(el)
    if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) return el
  }
  return null
}

// The page is zoomed (see main.css), so screen coordinates are divided back into page units.
const zoom = () => Number(getComputedStyle(document.documentElement).zoom) || 1

function show(el: HTMLElement, label?: string) {
  const full = (label ?? el.dataset.tip ?? el.innerText).replace(/\s+/g, ' ').trim()
  if (!full) return
  const z = zoom()
  const r = el.getBoundingClientRect()
  const below = r.bottom + 60 < window.innerHeight
  pos.value = { x: (r.left + r.width / 2) / z, y: (below ? r.bottom + 8 : r.top - 8) / z, below }
  text.value = full
  current = el
}

// Anything with data-hover-tip (a chart segment, a meter) always shows that text on hover.
const hoverTip = (start: EventTarget | null) =>
  start instanceof Element ? start.closest<HTMLElement>('[data-hover-tip]') : null

function onOver(e: MouseEvent) {
  const tipEl = hoverTip(e.target)
  if (tipEl) {
    if (tipEl !== current) show(tipEl, tipEl.dataset.hoverTip)
    return
  }
  const btn = iconButton(e.target)
  const el = btn ?? truncatedEl(e.target)
  if (el === current) return
  if (btn) show(btn, iconLabel(btn))
  else if (el) show(el)
  else hide()
}
function hide() {
  current = null
  text.value = ''
}

onMounted(() => {
  document.addEventListener('mouseover', onOver)
  document.addEventListener('scroll', hide, true)
  document.addEventListener('mousedown', hide, true)
})
onBeforeUnmount(() => {
  document.removeEventListener('mouseover', onOver)
  document.removeEventListener('scroll', hide, true)
  document.removeEventListener('mousedown', hide, true)
})
</script>

<template>
  <div
    v-if="text"
    class="overflow-tip"
    :class="{ above: !pos.below }"
    :style="{ left: `${pos.x}px`, top: `${pos.y}px` }"
    role="tooltip"
  >
    {{ text }}
  </div>
</template>

<style scoped>
.overflow-tip {
  position: fixed;
  z-index: 100;
  max-width: 380px;
  padding: 7px 12px;
  border-radius: 6px;
  background: var(--c-text);
  color: #fff;
  font-size: 13px;
  font-weight: 400;
  line-height: 1.5;
  text-align: start;
  white-space: normal;
  box-shadow: 0 8px 24px rgba(7, 25, 56, 0.2);
  transform: translateX(-50%);
  pointer-events: none;
}
.overflow-tip.above {
  transform: translate(-50%, -100%);
}
</style>
