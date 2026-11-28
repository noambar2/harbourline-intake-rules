<script setup lang="ts">
// The placement targets of a main target in the wizard. They show as the same table as on the
// intake rule page (name and profession in one cell, the stream's columns, conditions as chips),
// and editing happens in a side drawer, not inside the table: clicking a row or ✎ opens it with
// the form. The drawer edits a copy — "Cancel" leaves the row as it was, and a new placement course
// is added only on "Add".
import { computed, ref } from 'vue'
import SideDrawer from './SideDrawer.vue'
import { confirmDelete } from '@/stores/confirm'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import SearchSelect from './SearchSelect.vue'
import ConditionsEditor from './ConditionsEditor.vue'
import ConditionChips from './ConditionChips.vue'
import CopyFromTarget from './CopyFromTarget.vue'
import {
  baseOptions,
  cohortOptions,
  findTarget,
  hasNum,
  newSubTarget,
  subColumns,
  subValid,
  targetCatalog,
  targetLabel,
  uid,
  whoCanPlaceOptions,
  type Stream,
  type MainTarget,
  type SubTarget,
} from '@/data/intakeRules'

const props = defineProps<{
  subTargets: SubTarget[]
  showErrors?: boolean
  // Other main targets whose placement targets can be copied here (spec 13.2.1, 24.11).
  copySources?: MainTarget[]
  // The stream sets the fields and columns (spec 13.2).
  stream?: Stream
}>()
const div = computed<Stream>(() => props.stream ?? 'ba')
// As on the intake rule page: the profession joins the target's cell.
const cols = computed(() => {
  const all = subColumns(div.value)
  const prof = all.find((c) => c.key === 'profession')
  return all
    .filter((c) => c.key !== 'profession')
    .map((c) => (c.key === 'target' && prof ? { ...c, width: `${parseFloat(c.width) + parseFloat(prof.width)}%` } : c))
})
const text = (s: SubTarget, key: string) => {
  const v = (s as unknown as Record<string, unknown>)[key]
  return v == null || v === '' ? '' : String(v)
}

const targetOptions = targetCatalog.map((t) => ({ value: t.code, label: targetLabel(t) }))
const professionOf = (code: string) => {
  const t = findTarget(code)
  return t ? `${t.profession} · ${t.professionCode}` : ''
}
const valid = (s: SubTarget) => subValid(s, div.value)

// The drawer: `draft` is the copy being edited, `at` the row it came from (−1: a new one), and
// `insertAt` where a new one (or a duplicate) goes.
const draft = ref<SubTarget | null>(null)
const at = ref(-1)
const insertAt = ref(-1)
const tried = ref(false)

const clone = (s: SubTarget): SubTarget => ({ ...s, conditions: s.conditions.map((c) => ({ ...c })) })
function openEdit(i: number) {
  const s = props.subTargets[i]
  if (!s) return
  draft.value = clone(s)
  at.value = i
  insertAt.value = -1
  tried.value = false
}
function add() {
  draft.value = newSubTarget()
  at.value = -1
  insertAt.value = props.subTargets.length
  tried.value = false
}
// Duplicate a row: same quota, conditions and notes; only the target is left to choose.
function duplicate(i: number) {
  const src = props.subTargets[i]
  if (!src) return
  draft.value = { ...clone(src), id: uid('s'), targetCode: '', conditions: src.conditions.map((c) => ({ ...c, id: uid('c') })) }
  at.value = -1
  insertAt.value = i + 1
  tried.value = false
}
function close() {
  draft.value = null
}
function save() {
  const d = draft.value
  if (!d) return
  if (!valid(d)) {
    tried.value = true
    return
  }
  if (at.value >= 0) Object.assign(props.subTargets[at.value]!, d)
  else props.subTargets.splice(insertAt.value, 0, d)
  close()
}
function removeDraft() {
  if (at.value >= 0) props.subTargets.splice(at.value, 1)
  close()
}
async function remove(i: number) {
  const s = props.subTargets[i]
  if (await confirmDelete(`Delete this placement course?`)) props.subTargets.splice(i, 1)
}
function copyIn(subs: SubTarget[]) {
  props.subTargets.push(...subs)
}
const missing = (v: unknown) => tried.value && (typeof v === 'string' ? !v.trim() : !hasNum(v as number | null))
const isNew = computed(() => at.value < 0)
</script>

<template>
  <div v-if="subTargets.length" class="st-card">
    <table class="dv-table subs-table subs">
      <colgroup>
        <col v-for="c in cols" :key="c.key" :style="{ width: c.width }" />
        <col class="acts-col" />
      </colgroup>
      <thead>
        <tr>
          <th v-for="c in cols" :key="c.key">{{ c.key === 'target' ? 'Placement course · Faculty' : c.label }}</th>
          <th><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="(s, i) in subTargets"
          :key="s.id"
          :class="{ incomplete: (showErrors || !s.targetCode) && !valid(s), current: !!draft && at === i }"
          tabindex="0"
          @click="openEdit(i)"
          @keydown.enter="openEdit(i)"
        >
          <td v-for="c in cols" :key="c.key" :class="`c-${c.key}`">
            <template v-if="c.key === 'target'">
              <span class="t-name">{{ findTarget(s.targetCode)?.name ?? (s.targetCode || 'No course chosen') }}</span>
              <span v-if="findTarget(s.targetCode)" class="t-prof">{{ professionOf(s.targetCode) }}</span>
              <span v-if="!valid(s)" class="t-miss"><DvIcon name="warning" :size="12" />Details missing</span>
            </template>
            <ConditionChips v-else-if="c.key === 'conditions'" :conditions="s.conditions" />
            <b v-else-if="c.key === 'quantity'" class="qty">{{ s.quantity ?? '—' }}</b>
            <template v-else-if="text(s, c.key)">{{ text(s, c.key) }}</template>
            <span v-else class="empty">—</span>
          </td>
          <td class="acts" @click.stop>
            <button type="button" class="ico" aria-label="Edit" data-hover-tip="Edit" @click="openEdit(i)">
              <DvIcon name="edit" :size="15" />
            </button>
            <button type="button" class="ico" aria-label="Duplicate" data-hover-tip="Duplicate (only the course changes)" @click="duplicate(i)">
              <DvIcon name="copy" :size="15" />
            </button>
            <button type="button" class="ico del" aria-label="Delete" data-hover-tip="Delete" @click="remove(i)">
              <DvIcon name="trash" :size="15" />
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="add-row">
    <button type="button" class="dv-add" @click="add">
      <AppIcon name="plus" :size="16" />
      Add placement course
    </button>
    <CopyFromTarget :sources="copySources ?? []" :existing="subTargets.map((x) => x.targetCode)" @copy="copyIn" />
    <!-- The host's own action (e.g. "Save and close") at the far end of the same line. -->
    <div v-if="$slots.end" class="add-end"><slot name="end" /></div>
  </div>

  <SideDrawer
    :open="!!draft"
    :title="isNew ? 'New placement course' : 'Edit placement course'"
    :deletable="!isNew"
    :delete-question="`Delete this placement course?`"
    :save-label="isNew ? 'Add' : 'Save'"
    :error="draft && tried && !valid(draft) ? 'Fill in all the required fields marked' : ''"
    @close="close"
    @save="save"
    @remove="removeDraft"
  >
    <template v-if="draft">
      <section class="dr-sec">
        <div class="dv-field">
          <span class="dv-label"><span class="req">Course</span></span>
          <SearchSelect
            v-model="draft.targetCode"
            :options="targetOptions"
            placeholder="Start typing a course name or code..."
            :invalid="tried && !draft.targetCode"
          />
          <small v-if="draft.targetCode" class="hint">Faculty: {{ professionOf(draft.targetCode) }}</small>
        </div>
        <div class="two">
          <label class="dv-field">
            <span class="dv-label"><span class="req">{{ div === 'ba' ? 'Places available' : 'Quota' }}</span></span>
            <input
              v-model.number="draft.quantity"
              type="number"
              min="0"
              class="dv-input"
              placeholder="0"
              :class="{ invalid: missing(draft.quantity) }"
            />
          </label>
          <label v-if="div === 'grad'" class="dv-field">
            <span class="dv-label">Season</span>
            <select v-model="draft.season" class="dv-input" :class="{ placeholder: !draft.season }">
              <option :value="undefined" disabled>Click to choose</option>
              <option v-for="o in cohortOptions" :key="o" :value="o">{{ o }}</option>
            </select>
          </label>
        </div>
      </section>

      <section v-if="div !== 'prep'" class="dr-sec">
        <h3>Eligibility rules</h3>
        <ConditionsEditor :conditions="draft.conditions" :show-errors="tried" :fields="div === 'grad' ? ['entryScore'] : undefined" />
      </section>

      <!-- The grad stream: follow-up, study frame, who can place (spec 13.2). -->
      <section v-if="div === 'grad'" class="dr-sec">
        <h3>Intake details</h3>
        <div class="two">
          <label class="dv-field">
            <span class="dv-label">Follow-up</span>
<!-- Free text (24.11 summary; the client confirmed). -->
            <input v-model="draft.followUp" class="dv-input" placeholder="Free text" />
          </label>
          <label class="dv-field">
            <span class="dv-label">Session</span>
            <select v-model="draft.base" class="dv-input" :class="{ placeholder: !draft.base }">
              <option :value="undefined" disabled>Click to choose</option>
              <option v-for="o in baseOptions" :key="o" :value="o">{{ o }}</option>
            </select>
          </label>
        </div>
        <label class="dv-field">
          <span class="dv-label">Who can place</span>
          <select v-model="draft.whoCanPlace" class="dv-input" :class="{ placeholder: !draft.whoCanPlace }">
            <option :value="undefined" disabled>Click to choose</option>
            <option v-for="o in whoCanPlaceOptions" :key="o" :value="o">{{ o }}</option>
          </select>
        </label>
      </section>

      <section class="dr-sec">
        <label class="dv-field">
          <span class="dv-label">Notes</span>
          <textarea v-model="draft.notes" class="dv-input" rows="3" placeholder="Free text" />
        </label>
      </section>

    </template>
  </SideDrawer>
</template>

<style scoped>
/* As the read-only table on the intake rule page: a white card, a soft header row, roomy rows. */
.st-card {
  border: 1px solid #e3e9f6;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
}
.subs th {
  width: auto !important;
  height: 34px;
  background: #f5f7fc;
  border-bottom: 1px solid #e3e9f6;
  font-size: 12px;
  font-weight: 600;
  color: var(--c-muted-2);
}
.subs td {
  padding: 10px 12px;
  border-bottom-color: #eef1f7;
  font-size: 14px;
  color: var(--c-text);
}
.subs tbody tr {
  cursor: pointer;
}
.subs tbody tr:hover td {
  background: #fafbff;
}
.subs tbody tr.current td {
  background: var(--c-primary-soft);
}
.subs tbody tr:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: -2px;
}
.t-name {
  display: block;
  font-weight: 600;
}
.t-prof {
  display: block;
  margin-top: 1px;
  font-size: 12px;
  color: var(--c-muted);
}
.t-miss {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 2px;
  font-size: 12px;
  font-weight: 600;
  color: #c4361b;
}
.incomplete td:first-child {
  box-shadow: inset 3px 0 0 #e0452b;
}
.c-notes {
  font-size: 13px;
  color: var(--c-muted-2);
}
.empty {
  color: #c4c9d6;
}
.qty {
  font-weight: 600;
}
.acts-col {
  width: 126px;
}
.acts {
  white-space: nowrap;
  text-align: end;
}
/* The far icon lines up with the card's chevron above (18px from the edge); the column is wide
   enough for the three icons and both paddings, so the padding takes effect. */
.subs td.acts {
  padding-inline: 12px 10.5px;
}
.ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border-radius: 50%;
  color: var(--c-muted-2);
}
.ico + .ico {
  margin-inline-start: 2px;
}
.ico:hover {
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.ico.del:hover {
  background: rgba(255, 56, 60, 0.14);
  color: #ff383c;
}
.add-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}
.add-end {
  margin-inline-start: auto;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
