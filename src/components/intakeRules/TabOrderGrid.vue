<script setup lang="ts">
// "Desk tab order" grid, shown inline on the first wizard step — drag the pills (or use the
// arrow keys) to reorder the desk tabs. Edits the array in place.
import { computed, nextTick, ref } from 'vue'
import DvIcon from './DvIcon.vue'

const props = defineProps<{ tabs: string[]; readonly?: boolean }>()

const dragging = ref<number | null>(null)
const list = ref<HTMLElement | null>(null)
// Set just after the drag starts (changing the source's styles inside dragstart can cancel the drag).
const moving = ref(false)

// Reorders glide: each name slides from where it was to its new slot (the slots, and their numbers,
// stay put — the pills are re-filled, so the movement is replayed from the old positions).
function flip(mutate: () => void) {
  const before = new Map<string, DOMRect>()
  list.value?.querySelectorAll<HTMLElement>('.pill[data-name]').forEach((el) => before.set(el.dataset.name!, el.getBoundingClientRect()))
  mutate()
  nextTick(() => {
    list.value?.querySelectorAll<HTMLElement>('.pill[data-name]').forEach((el) => {
      const from = before.get(el.dataset.name!)
      if (!from) return
      const to = el.getBoundingClientRect()
      const dx = from.left - to.left
      const dy = from.top - to.top
      if (!dx && !dy) return
      el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.2, 0, 0, 1)' })
    })
  })
}
// 4 compact columns, the same when viewing (the intakeRule page) and editing (the wizard).
const cols = computed(() => 4)
const rows = computed(() => Math.ceil(props.tabs.length / cols.value))

function onDragStart(i: number, e: DragEvent) {
  dragging.value = i
  setTimeout(() => (moving.value = true), 0)
  e.dataTransfer?.setData('text/plain', String(i))
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
  // The browser's own drag image snapshots the pill with the grey slot around it, so it looks square.
  // Drag a rounded copy of the pill on a transparent background instead.
  const el = e.currentTarget as HTMLElement | null
  if (el && e.dataTransfer) {
    const r = el.getBoundingClientRect()
    const ghost = el.cloneNode(true) as HTMLElement
    Object.assign(ghost.style, {
      position: 'fixed',
      top: '-1000px',
      left: '-1000px',
      width: `${r.width}px`,
      height: `${r.height}px`,
      borderRadius: '999px',
      background: '#fff',
      fontWeight: '600',
      boxShadow: '0 4px 12px rgba(0, 70, 254, 0.22)',
      direction: 'ltr',
    })
    document.body.appendChild(ghost)
    e.dataTransfer.setDragImage(ghost, e.clientX - r.left, e.clientY - r.top)
    setTimeout(() => ghost.remove(), 0)
  }
}
function onDragEnter(i: number) {
  const from = dragging.value
  if (from === null || from === i) return
  flip(() => {
    const [item] = props.tabs.splice(from, 1)
    if (item !== undefined) props.tabs.splice(i, 0, item)
  })
  dragging.value = i
}
function move(i: number, delta: number) {
  const j = i + delta
  if (j < 0 || j >= props.tabs.length) return
  flip(() => {
    const [item] = props.tabs.splice(i, 1)
    if (item !== undefined) props.tabs.splice(j, 0, item)
  })
}
</script>

<template>
      <ol
        ref="list"
        class="grid"
        :class="{ 'is-dragging': moving }"
        :style="{ gridTemplateRows: `repeat(${rows}, auto)`, gridTemplateColumns: `repeat(${cols}, 1fr)` }"
      >
        <!-- Slots are keyed by position: each slot is a fixed frame with its number (grey, never moves);
             only the name inside it is dragged. -->
        <li
          v-for="(t, i) in tabs"
          class="slot"
          :key="i"
          @dragenter.prevent="onDragEnter(i)"
          @dragover.prevent
        >
          <span class="num">{{ i + 1 }}</span>
          <span v-if="readonly" class="pill static">{{ t }}</span>
          <span
            v-else
            class="pill"
            :data-name="t"
            :class="{ dragging: dragging === i }"
            tabindex="0"
            draggable="true"
            @dragstart="onDragStart(i, $event)"
            @dragend="(dragging = null), (moving = false)"
            @keydown.up.prevent="move(i, -1)"
            @keydown.down.prevent="move(i, 1)"
          >
            {{ t }}
            <DvIcon name="drag" :size="16" class="handle" />
          </span>
        </li>
      </ol>
</template>

<style scoped>
/* Four columns of slots; each slot is a grey pill with its number (fixed); the tab's name is a white
   pill 1px inside the slot's top, bottom and far end (the grey reads as a border), soft blue shadow. Dragging moves only the white pills between the slots; the dragged one shows
   where it will land — bold, with a soft shadow, same colors. */
.grid {
  list-style: none;
  display: grid;
  grid-auto-flow: column;
  gap: 6px 16px;
  margin: 0;
  padding: 0;
}
.slot {
  display: flex;
  align-items: stretch;
  height: 34px;
  padding-block: 1px;
  padding-inline-end: 1px;
  border-radius: 17px;
  background: #f1f3f8;
}
.num {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  font-size: 12px;
  font-weight: 700;
  color: var(--c-muted-2);
}
.pill {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 14px;
  border: 1px solid #e2e8f8;
  border-radius: 16px;
  background: #fff;
  box-shadow: -3px 1px 5px rgba(0, 70, 254, 0.08);
  font-size: 14px;
  color: var(--c-text);
  cursor: grab;
  user-select: none;
  outline: none;
  white-space: nowrap;
}
.pill.static {
  cursor: default;
}
.pill:focus-visible {
  box-shadow: inset 0 0 0 2px var(--c-primary);
}
.handle {
  flex-shrink: 0;
  color: #a3a8bb;
}
/* While dragging, only the fixed slots take the pointer: a name sliding out of the way under the
   cursor must not count as entering another slot (that swapped items back and forth). */
.is-dragging .pill {
  pointer-events: none;
}
.pill.dragging {
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(0, 70, 254, 0.22);
}
.pill:hover:not(.static) {
  border-color: #c3d1f7;
}
</style>
