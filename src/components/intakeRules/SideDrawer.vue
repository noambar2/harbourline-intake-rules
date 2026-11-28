<script setup lang="ts">
// The wizard's one way to add or edit an item (a basket, a main / source target, a placement
// target): a drawer from the page's far end over a dimmed page. The parent edits a copy in the
// default slot and decides what "save" means; the drawer only frames it — a title, the body,
// and at the bottom delete (when editing an existing item), cancel and save. Esc, ✕ and a click
// outside cancel. While it's open the wizard counts an open edit (it won't move on).
import { onBeforeUnmount, onMounted } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import { useOpenEdit } from './openEdits'
import { confirmDelete } from '@/stores/confirm'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    /** Shown under the save buttons when a save was tried with fields missing. */
    error?: string
    /** Delete is offered for an existing item only. */
    deletable?: boolean
    saveLabel?: string
    width?: number
    /** The delete confirmation's question, e.g. "Delete this course group?". */
    deleteQuestion?: string
  }>(),
  { saveLabel: 'Save', width: 520 },
)
const emit = defineEmits<{ close: []; save: []; remove: [] }>()
async function askRemove() {
  if (await confirmDelete(props.deleteQuestion ?? 'Delete this item?')) emit('remove')
}
useOpenEdit(() => props.open)

const onKey = (e: KeyboardEvent) => {
  // Esc closes the confirmation first, if it's open (ConfirmHost handles that).
  if (e.key === 'Escape' && props.open && !document.querySelector('.confirm-top')) emit('close')
}
onMounted(() => document.addEventListener('keydown', onKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onKey))
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer" :duration="230">
      <div v-if="open" class="dr-overlay" @click.self="emit('close')">
        <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-title" :style="{ width: `${width}px` }">
          <header class="dr-head">
            <h2 id="dr-title">{{ title }}</h2>
            <button type="button" class="dr-close" aria-label="Close" @click="emit('close')">
              <AppIcon name="close" :size="20" />
            </button>
          </header>
          <div class="dr-body">
            <slot />
            <p v-if="error" class="dr-err">{{ error }}</p>
          </div>
          <footer class="dr-foot">
            <button v-if="deletable" type="button" class="del-link" @click="askRemove">
              <DvIcon name="trash" :size="15" />
              Delete
            </button>
            <span class="sp" />
            <button type="button" class="btn btn-soft" @click="emit('close')">Cancel</button>
            <button type="button" class="btn btn-primary save-btn" @click="emit('save')">
              <AppIcon name="check" :size="16" />
              {{ saveLabel }}
            </button>
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.dr-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  justify-content: flex-end;
  background: rgba(7, 25, 56, 0.28);
}
.drawer {
  display: flex;
  flex-direction: column;
  max-width: calc(100vw - 40px);
  height: 100%;
  background: #fff;
  box-shadow: -8px 0 28px rgba(7, 25, 56, 0.16);
}
.dr-head {
  display: flex;
  align-items: center;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--c-divider);
}
.dr-head h2 {
  font-size: 18px;
  font-weight: 700;
  color: var(--c-brand);
}
.dr-close {
  margin-inline-start: auto;
  color: var(--c-muted);
}
.dr-body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 6px 22px 18px;
}
/* Sections of the form, divided by soft lines (the parent's markup uses these classes). */
.dr-body :deep(.dr-sec) {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 0;
}
.dr-body :deep(.dr-sec + .dr-sec) {
  border-top: 1px solid var(--c-divider);
}
.dr-body :deep(.dr-sec h3) {
  font-size: 14px;
  font-weight: 700;
  color: var(--c-primary-dark);
}
.dr-body :deep(.two) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}
.dr-body :deep(.hint) {
  font-size: 12px;
  color: var(--c-muted-2);
}
.dr-body :deep(.ro) {
  display: flex;
  align-items: center;
}
.dr-body :deep(.pct-pair) {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
/* Inputs have a default width; let the grid cells set it, so nothing spills past the drawer. */
.dr-body :deep(.two > *),
.dr-body :deep(.pct-pair > *) {
  min-width: 0;
}
.dr-body :deep(.conflict) {
  font-size: 12px;
  color: var(--c-danger);
}
.dr-body :deep(textarea.dv-input) {
  resize: vertical;
  min-height: 72px;
}
.dr-err {
  font-size: 13px;
  color: var(--c-danger);
}
.dr-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 22px;
  border-top: 1px solid var(--c-divider);
}
.sp {
  flex: 1;
}
.dr-foot .btn {
  height: 36px;
}
.save-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0 18px;
}
.del-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 16px;
  font-size: 13px;
  font-weight: 500;
  color: var(--c-danger);
}
.del-link:hover {
  background: #ffe8eb;
}
/* Slides in from the far end. */
.drawer-enter-active,
.drawer-leave-active {
  transition: background 0.2s;
}
.drawer-enter-active .drawer,
.drawer-leave-active .drawer {
  transition: transform 0.22s ease;
}
.drawer-enter-from,
.drawer-leave-to {
  background: transparent;
}
.drawer-enter-from .drawer,
.drawer-leave-to .drawer {
  transform: translateX(100%);
}
</style>
