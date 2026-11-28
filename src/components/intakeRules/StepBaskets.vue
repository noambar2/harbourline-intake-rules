<script setup lang="ts">
// Wizard step 2a — "Course groups": course groups and their main targets. Each basket is a card (its name,
// note and numbers) that opens to its main targets. Adding or editing a basket or a main target
// happens in the side drawer, on a copy: "Cancel" leaves things as they were, and a new one is
// added only on save.
import { computed, onMounted, reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import MetaLine from './MetaLine.vue'
import TargetSummaryRow from './TargetSummaryRow.vue'
import SideDrawer from './SideDrawer.vue'
import { confirmDelete } from '@/stores/confirm'
import MainTargetForm from './MainTargetForm.vue'
import PctInput from './PctInput.vue'
import NoteLine from './NoteLine.vue'
import {
  basketStats,
  hasNum,
  newBasket,
  newMainTarget,
  targetConflict,
  type Basket,
  type IntakeRule,
  type MainTarget,
} from '@/data/intakeRules'

const props = defineProps<{ d: IntakeRule; error?: string }>()
// Kept for the wizard's check; baskets are no longer edited in place, so it stays empty.
const editing = defineModel<string[]>('editing', { default: () => [] })

const expanded = reactive<Record<string, boolean>>({})
const stats = (b: Basket) => basketStats(b)
const pctBad = (v: number | null) => !hasNum(v) || v < 0 || v > 100

// ── Basket drawer ──────────────────────────────────────────────────────────────────────────
const basketDraft = ref<Basket | null>(null)
const basketAt = ref(-1)
const basketTried = ref(false)
const basketIsNew = computed(() => basketAt.value < 0)
const draftStats = computed(() => (basketDraft.value ? basketStats(basketDraft.value) : null))
const basketValid = (b: Basket) => !!b.name.trim() && hasNum(b.plans) && !pctBad(b.arrivalPct) && !pctBad(b.transferPct)
function addBasket() {
  basketDraft.value = newBasket()
  basketAt.value = -1
  basketTried.value = false
}
function editBasket(i: number) {
  const b = props.d.baskets[i]
  if (!b) return
  basketDraft.value = JSON.parse(JSON.stringify(b))
  basketAt.value = i
  basketTried.value = false
}
function saveBasket() {
  const b = basketDraft.value
  if (!b) return
  if (!basketValid(b)) {
    basketTried.value = true
    return
  }
  if (basketIsNew.value) {
    props.d.baskets.push(b)
    // A new basket opens, ready for its main targets.
    expanded[b.id] = true
  } else {
    const cur = props.d.baskets[basketAt.value]!
    Object.assign(cur, { name: b.name, plans: b.plans, arrivalPct: b.arrivalPct, transferPct: b.transferPct, notes: b.notes })
  }
  basketDraft.value = null
}
function removeBasketDraft() {
  if (basketAt.value >= 0) remove(basketAt.value)
  basketDraft.value = null
}
function remove(i: number) {
  props.d.baskets.splice(i, 1)
}
async function askRemove(i: number) {
  const b = props.d.baskets[i]
  if (b && (await confirmDelete(`Delete this course group and its courses?`))) remove(i)
}
// A new intake rule starts with the basket drawer open.
onMounted(() => {
  if (!props.d.baskets.length) addBasket()
})

// ── Main target drawer ─────────────────────────────────────────────────────────────────────
const targetDraft = ref<MainTarget | null>(null)
const targetBasket = ref<Basket | null>(null)
const targetAt = ref(-1)
const targetTried = ref(false)
const targetIsNew = computed(() => targetAt.value < 0)
const draftConflict = computed(() =>
  targetDraft.value ? targetConflict(props.d, targetDraft.value.targetCode, targetDraft.value.id) : '',
)
function addTarget(b: Basket) {
  targetDraft.value = newMainTarget()
  targetBasket.value = b
  targetAt.value = -1
  targetTried.value = false
}
function editTarget(b: Basket, i: number) {
  const t = b.targets[i]
  if (!t) return
  targetDraft.value = JSON.parse(JSON.stringify(t))
  targetBasket.value = b
  targetAt.value = i
  targetTried.value = false
}
function saveTarget() {
  const t = targetDraft.value
  const b = targetBasket.value
  if (!t || !b) return
  if (!t.targetCode || !t.placementType || draftConflict.value) {
    targetTried.value = true
    return
  }
  if (targetIsNew.value) b.targets.push(t)
  else Object.assign(b.targets[targetAt.value]!, t)
  targetDraft.value = null
}
function removeTargetDraft() {
  if (targetBasket.value && targetAt.value >= 0) targetBasket.value.targets.splice(targetAt.value, 1)
  targetDraft.value = null
}
async function removeTarget(b: Basket, id: string) {
  const t = b.targets.find((x) => x.id === id)
  if (!(await confirmDelete(`Delete this main course?`))) return
  b.targets = b.targets.filter((x) => x.id !== id)
}
void editing
</script>

<template>
  <div class="dv-title-row">
    <h1 class="dv-title">Course groups</h1>
    <MetaLine :d="d" />
  </div>

  <div class="list">
    <section v-for="(b, i) in d.baskets" :key="b.id" class="dv-card saved" :class="{ open: expanded[b.id] }">
      <span class="badge">Group {{ i + 1 }}</span>
      <div
        class="head bk-grid"
        role="button"
        tabindex="0"
        :aria-expanded="!!expanded[b.id]"
        @click="expanded[b.id] = !expanded[b.id]"
        @keydown.enter.self="expanded[b.id] = !expanded[b.id]"
      >
        <div class="name">
          <div class="title-line">
            <h2>{{ b.name }}</h2>
            <span class="count-tag">{{ stats(b).targets }} main {{ stats(b).targets === 1 ? 'course' : 'courses' }}</span>
          </div>
          <NoteLine v-if="b.notes" :text="b.notes" @click.stop />
        </div>
        <dl class="sum-stat"><dt>Places</dt><dd>{{ stats(b).plans }}</dd></dl>
        <dl class="sum-stat"><dt>Exp. uptake</dt><dd>{{ stats(b).arrival }}<span class="pct">{{ b.arrivalPct ?? 0 }}%</span></dd></dl>
        <dl class="sum-stat"><dt>Exp. transfer</dt><dd>{{ stats(b).transfer }}<span class="pct">{{ b.transferPct ?? 0 }}%</span></dd></dl>
        <dl class="sum-stat"><dt>Confirmed</dt><dd>{{ stats(b).stabilized }}</dd></dl>
        <div class="head-acts" @click.stop @keydown.stop>
          <button type="button" class="act" aria-label="Edit group" data-hover-tip="Edit group" @click="editBasket(i)">
            <DvIcon name="edit" :size="17" />
          </button>
          <button type="button" class="act del" aria-label="Delete group" data-hover-tip="Delete group" @click="askRemove(i)">
            <DvIcon name="trash" :size="17" />
          </button>
        </div>
        <AppIcon :name="expanded[b.id] ? 'chevron-up' : 'chevron-down'" :size="22" class="chev" />
      </div>

      <div v-if="expanded[b.id]" class="body">
        <!-- Placement targets are set in the next step, so the targets here are summary rows;
             a main target is added or edited in the drawer. -->
        <TargetSummaryRow
          v-for="(t, ti) in b.targets"
          :key="t.id"
          class="trow"
          :target="t"
          @edit="editTarget(b, ti)"
          @remove="removeTarget(b, t.id)"
        />
        <p v-if="!b.targets.length" class="empty">No courses set up for this group</p>
        <div class="body-add">
          <button type="button" class="dv-add" @click="addTarget(b)">
            <AppIcon name="plus" :size="16" />
            Add main course
          </button>
        </div>
      </div>
    </section>

    <p v-if="error" class="err">{{ error }}</p>

    <button type="button" class="dv-add wide" @click="addBasket">
      <AppIcon name="plus" :size="16" />
      Add course group
    </button>
  </div>

  <!-- Basket drawer -->
  <SideDrawer
    :open="!!basketDraft"
    :title="basketIsNew ? 'New course group' : 'Edit course group'"
    :deletable="!basketIsNew"
    :delete-question="`Delete this course group and its courses?`"
    :save-label="basketIsNew ? 'Add group' : 'Save'"
    :error="basketTried && basketDraft && !basketValid(basketDraft) ? 'Fill in all the required fields marked' : ''"
    @close="basketDraft = null"
    @save="saveBasket"
    @remove="removeBasketDraft"
  >
    <template v-if="basketDraft && draftStats">
      <section class="dr-sec">
        <label class="dv-field">
          <span class="dv-label"><span class="req">Group name</span></span>
          <input
            v-model="basketDraft.name"
            class="dv-input"
            placeholder="Type the group name..."
            :class="{ invalid: basketTried && !basketDraft.name.trim() }"
          />
        </label>
        <label class="dv-field">
          <span class="dv-label">Group note</span>
          <textarea v-model="basketDraft.notes" class="dv-input" rows="2" placeholder="Free text - a general note on the group" />
        </label>
      </section>
      <section class="dr-sec">
        <h3>Numbers</h3>
        <div class="two">
          <label class="dv-field">
            <span class="dv-label">
              <span class="req">Places</span>
              <AppIcon name="info" :size="13" class="lbl-info" data-hover-tip="Number of places (applicants) expected in the group" />
            </span>
            <input
              v-model.number="basketDraft.plans"
              type="number"
              min="0"
              class="dv-input"
              placeholder="0"
              :class="{ invalid: basketTried && !hasNum(basketDraft.plans) }"
            />
          </label>
          <div class="dv-field">
            <span class="dv-label">
              Confirmed
              <AppIcon name="info" :size="13" class="lbl-info" data-hover-tip="Calculated automatically from the confirmed enrolments in the chosen courses" />
            </span>
            <span class="dv-input readonly ro">{{ draftStats.stabilized }}</span>
          </div>
          <div class="dv-field">
            <span class="dv-label"><span class="req">Exp. uptake</span></span>
            <div class="pct-pair">
              <PctInput v-model="basketDraft.arrivalPct" :invalid="basketTried && pctBad(basketDraft.arrivalPct)" />
              <span class="dv-input readonly ro">{{ draftStats.arrival }}</span>
            </div>
          </div>
          <div class="dv-field">
            <span class="dv-label"><span class="req">Exp. transfer</span></span>
            <div class="pct-pair">
              <PctInput v-model="basketDraft.transferPct" :invalid="basketTried && pctBad(basketDraft.transferPct)" />
              <span class="dv-input readonly ro">{{ draftStats.transfer }}</span>
            </div>
          </div>
        </div>
        <small v-if="basketIsNew" class="hint">Main courses are added on the group's card once it's saved.</small>
      </section>
    </template>
  </SideDrawer>

  <!-- Main target drawer -->
  <SideDrawer
    :open="!!targetDraft"
    :title="targetIsNew ? `New main course · ${targetBasket?.name ?? ''}` : 'Edit main course'"
    :deletable="!targetIsNew"
    :delete-question="`Delete this main course?`"
    :save-label="targetIsNew ? 'Add' : 'Save'"
    :error="targetTried && targetDraft && (!targetDraft.targetCode || !targetDraft.placementType) ? 'Fill in all the required fields marked' : ''"
    @close="targetDraft = null"
    @save="saveTarget"
    @remove="removeTargetDraft"
  >
    <MainTargetForm v-if="targetDraft" :target="targetDraft" :show-errors="targetTried" :conflict="draftConflict" />
  </SideDrawer>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
/* As on the intake rule page: a white card when closed; open — light blue with a soft blue frame,
   its targets inside on white. */
.saved {
  position: relative;
  padding: 0;
  border: 1px solid #d3ddf3;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.05);
}
.saved.open {
  background: #eef3fe;
  border-color: #9db8f2;
  box-shadow: 0 0 0 1px #9db8f2;
}
.badge {
  position: absolute;
  top: -10px;
  inset-inline-start: 18px;
  z-index: 1;
  padding: 1px 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 10px;
  background: var(--c-primary);
  color: #fff;
  font-size: 12px;
  font-weight: 700;
}
.head {
  padding: 18px 18px 14px;
  cursor: pointer;
  border-radius: inherit;
  outline: none;
}
.saved:not(.open) .head:hover {
  background: #f8faff;
}
/* No "Courses" column (the count is a tag by the name): the name takes that column too. */
.head .name {
  grid-column: span 2;
}
.title-line {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
}
.head:focus-visible {
  box-shadow: inset 0 0 0 2px var(--c-primary);
}
/* The name column takes the free space, so a long note truncates instead of pushing the numbers. */
.name {
  min-width: 0;
  padding-inline-end: 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}
.name h2 {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 700;
  color: var(--c-brand);
}
.chev {
  justify-self: end;
  color: var(--c-text);
}
.body {
  display: flex;
  flex-direction: column;
  margin: 0 14px 14px;
  padding: 4px 16px 10px;
  border: 1px solid #d6e1f8;
  border-radius: 8px;
  background: #fff;
}
/* The target rows read as one list, separated by hairlines. */
.trow {
  padding: 10px 0;
}
/* Adding a main target, under the basket's list. */
.body-add {
  padding-top: 10px;
}
.trow + .body-add,
.empty + .body-add {
  border-top: 1px solid var(--c-divider);
}
.lbl-info {
  margin-inline-start: 4px;
  color: var(--c-muted);
  vertical-align: -2px;
}
.trow + .trow {
  border-top: 1px solid var(--c-divider);
}
.body > .mt + .mt {
  border-top: 1px solid var(--c-divider);
  border-radius: 0;
}
.empty {
  font-size: 14px;
  color: var(--c-muted-2);
}
.head-acts {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}
/* The delete confirmation floats over the numbers rather than resizing the column. */
.head-acts .confirm {
  position: absolute;
  inset-inline-end: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(7, 25, 56, 0.14);
  white-space: nowrap;
}
.act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: var(--c-primary);
}
.act:hover {
  background: var(--c-primary-soft);
}
.act.del {
  color: var(--c-muted-2);
}
.act.del:hover {
  background: #ffe8eb;
  color: var(--c-danger);
}
.confirm-q {
  font-size: 13px;
  white-space: nowrap;
  margin-inline-end: 4px;
}
.btn.sm {
  height: 28px;
  padding: 0 12px;
}
.err {
  margin-top: -14px;
  font-size: 13px;
  color: var(--c-danger);
}
</style>
