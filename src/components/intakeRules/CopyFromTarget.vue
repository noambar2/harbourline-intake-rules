<script setup lang="ts">
// "Copy from another course" (spec 13.2.1, 24.11): copy the placement courses already set for another main
// target — quotas, conditions and notes — instead of entering them all again.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import DvIcon from './DvIcon.vue'
import { findTarget, uid, type MainTarget, type SubTarget } from '@/data/intakeRules'

// `existing`: the placement targets already set here — they're not copied again (no duplicates).
const props = defineProps<{ sources: MainTarget[]; existing?: string[] }>()
const have = (code: string) => !!props.existing?.includes(code)
const fresh = (t: MainTarget) => t.subTargets.filter((s) => s.targetCode && !have(s.targetCode))
const emit = defineEmits<{ copy: [subs: SubTarget[]] }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

function pick(t: MainTarget) {
  const subs = fresh(t)
  if (!subs.length) return
  emit('copy', subs.map((s) => ({ ...s, id: uid('s'), conditions: s.conditions.map((c) => ({ ...c, id: uid('c') })) })))
  open.value = false
}
const nameOf = (t: MainTarget) => findTarget(t.targetCode)?.name ?? t.targetCode

function onDoc(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
defineExpose({ hasSources: () => props.sources.length > 0 })
</script>

<template>
  <div v-if="sources.length" ref="root" class="copy" @keydown.esc="open = false">
    <button type="button" class="dv-add copy-btn" :aria-expanded="open" @click="open = !open">
      <DvIcon name="copy" :size="15" />
      Copy from another course
    </button>
    <div v-if="open" class="menu" role="menu">
      <p class="menu-title">Copy placement courses from... (only those not here yet)</p>
      <button
        v-for="t in sources"
        :key="t.id"
        type="button"
        class="item"
        role="menuitem"
        :disabled="!fresh(t).length"
        @click="pick(t)"
      >
        <span class="nm">{{ nameOf(t) }}</span>
        <small>{{ t.targetCode }}</small>
        <span class="count">
          <template v-if="!fresh(t).length">All already here</template>
          <template v-else-if="fresh(t).length < t.subTargets.length">
            {{ fresh(t).length === 1 ? '1 new' : `${fresh(t).length} new` }} of {{ t.subTargets.length }}
          </template>
          <template v-else>{{ t.subTargets.length }} placement {{ t.subTargets.length === 1 ? 'course' : 'courses' }}</template>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.copy {
  position: relative;
}
.copy-btn {
  background: #fff;
  border: 1px solid var(--c-border-2);
}
.menu {
  position: absolute;
  bottom: calc(100% + 6px);
  inset-inline-start: 0;
  z-index: 30;
  width: 340px;
  max-height: 280px;
  overflow: auto;
  padding: 6px;
  background: #fff;
  border: 1px solid var(--c-border-2);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(7, 25, 56, 0.14);
}
.menu-title {
  padding: 6px 10px 4px;
  font-size: 12px;
  color: var(--c-muted);
}
.item {
  display: flex;
  align-items: baseline;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border-radius: 6px;
  font-size: 14px;
  text-align: start;
}
.item:hover:not(:disabled) {
  background: var(--c-primary-soft);
}
.item:disabled {
  cursor: default;
  opacity: 0.5;
}
.nm {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--c-text);
}
.item small {
  font-size: 12px;
  color: var(--c-muted);
}
.count {
  margin-inline-start: auto;
  flex-shrink: 0;
  font-size: 12px;
  color: var(--c-muted-2);
}
</style>
