<script setup lang="ts">
// Wizard step 2a — "Course groups": course groups and their main courses. Groups being edited are
// tracked by id in `editing`; saved groups collapse into an accordion whose header shows the
// group's name, note and numbers, and whose body lists its main courses.
import { reactive, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import BasketEditor from './BasketEditor.vue'
import MetaLine from './MetaLine.vue'
import MainTargetFields from './MainTargetFields.vue'
import TargetSummaryRow from './TargetSummaryRow.vue'
import NoteLine from './NoteLine.vue'
import { basketStats, newBasket, type Basket, type Directive, type MainTarget } from '@/data/directives'

const props = defineProps<{ d: Directive; error?: string }>()
const editing = defineModel<string[]>('editing', { default: () => [] })

const expanded = reactive<Record<string, boolean>>({})
const confirmDelete = ref<string | null>(null)
const stats = (b: Basket) => basketStats(b)

function add() {
  const b = newBasket()
  props.d.baskets.push(b)
  editing.value = [...editing.value, b.id]
}
function close(id: string) {
  editing.value = editing.value.filter((x) => x !== id)
}
function edit(id: string) {
  if (!editing.value.includes(id)) editing.value = [...editing.value, id]
}
// Editing one main course in place: only its row turns into fields; "Edit group" still opens
// the whole group. Cancel puts back the values it had when editing started.
const editTarget = ref<string | null>(null)
const targetErrors = ref(false)
let snapshot: MainTarget | null = null
function startTargetEdit(t: MainTarget) {
  snapshot = JSON.parse(JSON.stringify(t))
  editTarget.value = t.id
  targetErrors.value = false
}
function saveTarget(t: MainTarget) {
  targetErrors.value = true
  if (!t.targetCode || !t.placementType) return
  editTarget.value = null
  snapshot = null
}
function cancelTarget(t: MainTarget) {
  if (snapshot) Object.assign(t, snapshot)
  editTarget.value = null
  snapshot = null
}
function removeTarget(b: Basket, id: string) {
  b.targets = b.targets.filter((t) => t.id !== id)
}
function remove(i: number) {
  const [b] = props.d.baskets.splice(i, 1)
  if (b) close(b.id)
  confirmDelete.value = null
}
</script>

<template>
  <div class="dv-title-row">
    <h1 class="dv-title">Course groups</h1>
    <MetaLine :d="d" />
  </div>

  <div class="list">
    <template v-for="(b, i) in d.baskets" :key="b.id">
      <BasketEditor v-if="editing.includes(b.id)" :basket="b" :index="i" @save="close(b.id)" @remove="remove(i)" />
      <section v-else class="dv-card saved" :class="{ open: expanded[b.id] }">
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
            <h2>{{ b.name }}</h2>
            <NoteLine v-if="b.notes" :text="b.notes" @click.stop />
          </div>
          <dl class="sum-stat"><dt>Places</dt><dd>{{ stats(b).plans }}</dd></dl>
          <dl class="sum-stat"><dt>Exp. uptake</dt><dd>{{ stats(b).arrival }}<span class="pct">{{ b.arrivalPct ?? 0 }}%</span></dd></dl>
          <dl class="sum-stat"><dt>Exp. transfer</dt><dd>{{ stats(b).evac }}<span class="pct">{{ b.evacPct ?? 0 }}%</span></dd></dl>
          <dl class="sum-stat"><dt>Confirmed</dt><dd>{{ stats(b).stabilized }}</dd></dl>
          <dl class="sum-stat"><dt>Courses</dt><dd>{{ stats(b).targets }}</dd></dl>
          <div class="head-acts" @click.stop @keydown.stop>
            <div v-if="confirmDelete === b.id" class="confirm">
              <span class="confirm-q">Delete this group?</span>
              <button type="button" class="btn dv-btn-danger sm" @click="remove(i)">Delete</button>
              <button type="button" class="btn btn-soft sm" @click="confirmDelete = null">Cancel</button>
            </div>
            <template v-else>
              <button type="button" class="act" title="Edit group" aria-label="Edit group" @click="edit(b.id)">
                <DvIcon name="edit" :size="17" />
              </button>
              <button type="button" class="act del" title="Delete group" aria-label="Delete group" @click="confirmDelete = b.id">
                <DvIcon name="trash" :size="17" />
              </button>
            </template>
          </div>
          <AppIcon :name="expanded[b.id] ? 'chevron-up' : 'chevron-down'" :size="22" class="chev" />
        </div>

        <div v-if="expanded[b.id]" class="body">
          <!-- Placement courses are set in the next step, so the courses here are summary rows only.
               They share the header's grid; Faculty spans two of its number columns. -->
          <template v-for="t in b.targets" :key="t.id">
          <div v-if="editTarget === t.id" class="trow tedit">
            <MainTargetFields :target="t" :show-errors="targetErrors">
              <button type="button" class="btn btn-soft sm" @click="cancelTarget(t)">Cancel</button>
              <button type="button" class="btn btn-primary sm" @click="saveTarget(t)">
                <AppIcon name="check" :size="14" />
                Save
              </button>
            </MainTargetFields>
          </div>
          <TargetSummaryRow v-else class="trow" :target="t" @edit="startTargetEdit(t)" @remove="removeTarget(b, t.id)" />
          </template>
          <p v-if="!b.targets.length" class="empty">No courses set up for this group</p>
        </div>
      </section>
    </template>

    <p v-if="error" class="err">{{ error }}</p>

    <button type="button" class="dv-add wide" @click="add">
      <AppIcon name="plus" :size="16" />
      Add course group
    </button>
  </div>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: 30px;
}
.saved {
  position: relative;
  padding: 0;
}
.badge {
  position: absolute;
  top: -12px;
  inset-inline-start: 20px;
  z-index: 1;
  height: 24px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  border-radius: 12px;
  background: var(--c-primary);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
}
.head {
  padding: 22px 30px 20px;
  cursor: pointer;
  border-radius: inherit;
  outline: none;
}
.head:hover {
  background: #fafbff;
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
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 500;
  color: var(--c-primary-dark);
}
.chev {
  justify-self: end;
  color: var(--c-text);
}
.body {
  display: flex;
  flex-direction: column;
  padding: 6px 30px 18px;
  border-top: 1px solid var(--c-divider);
}
/* The course rows read as one list, separated by hairlines. */
.trow {
  padding: 10px 0;
}
/* The one main course being edited: its fields on a light tint, the full width of the row. */
.trow.tedit {
  margin-inline: -30px;
  padding: 14px 30px;
  background: #f7f9ff;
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
