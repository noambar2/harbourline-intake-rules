<script setup lang="ts">
// Wizard step 3 — "Other confirmed" (undergraduate): main courses outside the course groups, each a card whose
// placement courses are edited in the card itself, like on "Placement courses". In grad / prep this is
// the stream's source / predicted targets step (their placement targets come in the next step).
// Adding or editing a target's own fields happens in the side drawer, on a copy.
import { computed, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import MainTargetCard from './MainTargetCard.vue'
import MainTargetForm from './MainTargetForm.vue'
import SideDrawer from './SideDrawer.vue'
import MetaLine from './MetaLine.vue'
import { STREAMS, streamOf, newMainTarget, sourceValid, targetConflict, type IntakeRule, type MainTarget } from '@/data/intakeRules'

const props = defineProps<{ d: IntakeRule }>()
const div = computed(() => streamOf(props.d))
const openMap = reactive<Record<string, boolean>>({})

// Main targets whose placement targets can be copied into another one.
const sourcesFor = (selfId: string) =>
  [...props.d.baskets.flatMap((b) => b.targets), ...props.d.rest].filter((t) => t.id !== selfId && t.subTargets.length)

// The drawer
const draft = ref<MainTarget | null>(null)
const at = ref(-1)
const tried = ref(false)
const isNew = computed(() => at.value < 0)
const conflict = computed(() => (draft.value ? targetConflict(props.d, draft.value.targetCode, draft.value.id) : ''))
// The target's own fields (its placement targets are checked on its card).
const fieldsValid = (t: MainTarget) => sourceValid(t, div.value) && !conflict.value

function add() {
  draft.value = { ...newMainTarget(), placementType: div.value === 'prep' ? '' : 'Deferrals' }
  at.value = -1
  tried.value = false
}
function edit(i: number) {
  const t = props.d.rest[i]
  if (!t) return
  draft.value = JSON.parse(JSON.stringify(t))
  at.value = i
  tried.value = false
}
function save() {
  const t = draft.value
  if (!t) return
  if (!fieldsValid(t)) {
    tried.value = true
    return
  }
  if (isNew.value) {
    props.d.rest.push(t)
    // In BA a new target opens, ready for its placement targets.
    if (div.value === 'ba') openMap[t.id] = true
  } else Object.assign(props.d.rest[at.value]!, t)
  draft.value = null
}
function removeDraft() {
  if (at.value >= 0) remove(at.value)
  draft.value = null
}
function remove(i: number) {
  props.d.rest.splice(i, 1)
}
const title = computed(() => {
  const what = div.value === 'ba' ? 'main course' : 'course'
  return isNew.value ? `New ${what}` : `Edit ${what}`
})
</script>

<template>
  <div class="dv-title-row">
    <h1 class="dv-title">{{ STREAMS[div].sourcesTitle }}</h1>
    <MetaLine :d="d" />
  </div>

  <div class="list">
    <MainTargetCard
      v-for="(t, i) in d.rest"
      :key="t.id"
      v-model:open="openMap[t.id]"
      :target="t"
      :editable="div === 'ba'"
      :summary-only="div !== 'ba'"
      row-actions
      :copy-sources="sourcesFor(t.id)"
      :stream="div"
      @edit="edit(i)"
      @remove="remove(i)"
    />

    <p v-if="!d.rest.length" class="none">
      {{ div === 'ba' ? 'No other confirmed enrolments set up. Add a main course if some confirmed enrolments don\'t belong to any course group.' : `${STREAMS[div].sourcesHint}. Add a course to start.` }}
    </p>

    <button type="button" class="dv-add wide" @click="add">
      <AppIcon name="plus" :size="16" />
      {{ div === 'ba' ? 'Add main course' : 'Add course' }}
    </button>
  </div>

  <SideDrawer
    :open="!!draft"
    :title="title"
    :deletable="!isNew"
    :delete-question="`Delete this ${div === 'ba' ? 'main course' : 'course'}?`"
    :save-label="isNew ? 'Add' : 'Save'"
    :error="tried && draft && !sourceValid(draft, div) ? 'Fill in all the required fields marked' : ''"
    @close="draft = null"
    @save="save"
    @remove="removeDraft"
  >
    <template v-if="draft">
      <MainTargetForm :target="draft" :stream="div" :show-errors="tried" :conflict="conflict" :transfer-required="div === 'ba'" />
      <p v-if="isNew && div === 'ba'" class="drawer-note">Placement courses are added on the course's card once it's saved.</p>
    </template>
  </SideDrawer>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.none {
  margin: 0;
  padding: 24px;
  border-radius: 10px;
  background: var(--c-surface);
  text-align: center;
  font-size: 14px;
  color: var(--c-muted);
}
.drawer-note {
  font-size: 12px;
  color: var(--c-muted-2);
}
</style>
