<script setup lang="ts">
// Wizard step 3 — "Placement courses": per course group (tabs), choose where each main course's applicants can be placed.
import { computed, reactive, ref } from 'vue'
import BasketStats from './BasketStats.vue'
import MainTargetCard from './MainTargetCard.vue'
import MetaLine from './MetaLine.vue'
import NoteLine from './NoteLine.vue'
import { STREAMS, streamOf, type IntakeRule } from '@/data/intakeRules'

const props = defineProps<{ d: IntakeRule; showErrors?: boolean; initialBasket?: string }>()

const activeId = ref(props.initialBasket ?? props.d.baskets[0]?.id ?? '')
const active = computed(() => props.d.baskets.find((b) => b.id === activeId.value) ?? props.d.baskets[0])
const openMap = reactive<Record<string, boolean>>({})

// Main courses (any course group, or Other confirmed) whose placement courses can be copied to another one.
const sourcesFor = (selfId: string) =>
  [...props.d.baskets.flatMap((b) => b.targets), ...props.d.rest].filter((t) => t.id !== selfId && t.subTargets.length)

// grad / prep: no baskets — the placement targets of each source / predicted target.
const div = computed(() => streamOf(props.d))

const missing = (id: string) => {
  const b = props.d.baskets.find((x) => x.id === id)
  return !!b && b.targets.some((t) => !t.subTargets.length)
}
</script>

<template>
  <template v-if="div !== 'ba'">
    <div class="dv-title-row">
      <h1 class="dv-title">Placement courses</h1>
      <MetaLine :d="d" />
    </div>
    <p class="div-hint">The quotas and placement details for each course in "{{ STREAMS[div].sourcesTitle }}"</p>
    <div class="cards">
      <MainTargetCard
        v-for="t in d.rest"
        :key="t.id"
        v-model:open="openMap[t.id]"
        :target="t"
        editable
        :show-errors="showErrors"
        :copy-sources="sourcesFor(t.id)"
        :stream="div"
      />
      <p v-if="!d.rest.length" class="div-hint">No courses were set up in the previous step</p>
    </div>
  </template>
  <template v-else>
  <nav class="tabs" aria-label="Course groups">
    <button
      v-for="b in d.baskets"
      :key="b.id"
      type="button"
      class="tab"
      :class="{ active: b.id === active?.id }"
      @click="activeId = b.id"
    >
      {{ b.name }}
      <span v-if="missing(b.id)" class="dot" title="Some courses have no placement courses" />
    </button>
  </nav>

  <template v-if="active">
    <div class="banner">
      <div class="banner-name">
        <h2>{{ active.name }}</h2>
        <NoteLine v-if="active.notes" :text="active.notes" />
      </div>
      <BasketStats :basket="active" tone="blue" />
    </div>

    <!-- Figma: the step title sits between the basket banner and its target cards. -->
    <div class="dv-title-row targets-title">
      <h1 class="dv-title">Placement courses</h1>
      <MetaLine :d="d" />
    </div>

    <div class="cards">
      <MainTargetCard
        v-for="t in active.targets"
        :key="t.id"
        v-model:open="openMap[t.id]"
        :target="t"
        editable
        :show-errors="showErrors"
        :copy-sources="sourcesFor(t.id)"
      />
    </div>
  </template>
  </template>
</template>

<style scoped>
.div-hint {
  margin: -8px 0 16px;
  font-size: 14px;
  color: var(--c-muted-2);
}
.targets-title {
  margin-top: 24px;
}
.tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 10px;
  margin-bottom: 20px;
}
.tab {
  position: relative;
  height: 32px;
  padding: 0 20px;
  border: 1px solid #8f94aa;
  border-radius: 16px;
  background: #fff;
  font-size: 12px;
  color: var(--c-text);
}
.tab.active {
  border-color: var(--c-primary);
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.dot {
  position: absolute;
  top: -2px;
  inset-inline-end: 6px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--c-danger);
}
.banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 18px;
  border: 1px solid #9db8f2;
  border-radius: 10px;
  box-shadow: 0 0 0 1px #9db8f2;
  background: #eef3fe;
}
/* Same text sizes as a basket in the basket step, in the banner's brand blue. */
.banner-name {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
}
.banner h2 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: var(--c-brand);
}
.banner :deep(.note-line) {
  color: var(--c-brand);
}
.cards {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
</style>
