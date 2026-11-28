<script setup lang="ts">
// A basket's main target as an expandable card. In the wizard ("Placement courses") the body edits
// the targets applicants can be placed into; on the summary/detail pages it's a read-only table.
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import SubTargetsTable from './SubTargetsTable.vue'
import SubTargetsEditor from './SubTargetsEditor.vue'
import CopyFromTarget from './CopyFromTarget.vue'
import { confirmDelete } from '@/stores/confirm'
import { STREAMS, findTarget, newSubTarget, subValid, type Stream, type MainTarget } from '@/data/intakeRules'

const props = defineProps<{
  target: MainTarget
  editable?: boolean
  showErrors?: boolean
  // Header only: no expand and no placement-targets count (used before that step is reached).
  summaryOnly?: boolean
  // "Other confirmed": the whole target is edited in a separate editor, so the view's edit button
  // asks the parent to switch to it instead of editing the placement targets in place.
  externalEdit?: boolean
  // Edit / delete icons on the header itself (Other confirmed), so a saved target is changed or
  // removed without opening it first.
  rowActions?: boolean
  // Other main targets whose placement targets can be copied into this one.
  copySources?: MainTarget[]
  // The stream sets the placement-target fields and columns, and the word for the confirmed.
  stream?: Stream
}>()
const emit = defineEmits<{ edit: []; remove: [] }>()
async function askRemove() {
  if (await confirmDelete(`Delete this course?`)) emit('remove')
}
const open = defineModel<boolean>('open', { default: false })

const info = computed(() => findTarget(props.target.targetCode))

// In the wizard the placement targets are always editable: the table with its edit icons, and
// adding / editing happens in the side drawer (so there's nothing to "save and close" here).
const subsValid = computed(() => props.target.subTargets.every((s) => subValid(s, props.stream ?? 'ba')))
const editing = computed(() => !!props.editable && !props.externalEdit)
const errors = computed(() => !!props.showErrors)

function startEdit() {
  if (props.externalEdit) return emit('edit')
  open.value = true
}
function add() {
  if (props.externalEdit) return emit('edit')
  props.target.subTargets.push(newSubTarget())
  open.value = true
}
function copyIn(subs: MainTarget['subTargets']) {
  props.target.subTargets.push(...subs)
  open.value = true
}
function toggle() {
  if (!props.summaryOnly) open.value = !open.value
}
</script>

<template>
  <section class="mt" :class="{ open, editable, compact: summaryOnly }">
    <div
      class="head bk-grid"
      :class="{ static: summaryOnly }"
      :role="summaryOnly ? undefined : 'button'"
      :tabindex="summaryOnly ? undefined : 0"
      :aria-expanded="summaryOnly ? undefined : open"
      @click="toggle"
      @keydown.enter.self="toggle"
    >
      <div class="title">
        <div class="title-text">
          <h3>
            <span class="nm">{{ info?.name ?? 'No course chosen' }}</span>
            <small>{{ target.targetCode }}</small>
            <template v-if="rowActions && !summaryOnly">
              <span v-if="target.subTargets.length" class="count-tag">{{ target.subTargets.length }} placement {{ target.subTargets.length === 1 ? 'course' : 'courses' }}</span>
              <span v-else class="count-tag warn"><DvIcon name="warning" :size="12" />0 placement courses</span>
            </template>
          </h3>
          <p class="note">
            <AppIcon name="info" :size="14" />
            <span>{{ target.notes || 'No notes on the main course' }}</span>
          </p>
        </div>
      </div>
      <!-- Same grid as the basket step: Faculty spans two number columns, and the placement-targets
           count takes the column the basket uses for its edit / delete icons. -->
      <dl class="sum-stat wide">
        <dt>Faculty</dt>
        <dd :data-tip="info ? `${info.profession} ${info.professionCode}` : undefined">
          {{ info?.profession ?? '-' }}<span class="code">{{ info?.professionCode }}</span>
        </dd>
      </dl>
      <dl class="sum-stat">
        <dt>
          Placement type
          <AppIcon v-if="stream === 'grad'" name="info" :size="12" class="dt-info" data-hover-tip="Population" />
        </dt>
        <dd>{{ target.placementType || '-' }}</dd>
      </dl>
      <dl class="sum-stat"><dt>Transfer target</dt><dd>{{ target.transferTarget || '-' }}</dd></dl>
      <dl class="sum-stat"><dt>{{ STREAMS[stream ?? 'ba'].stabWord }}</dt><dd>{{ info?.stabilized ?? 0 }}</dd></dl>
      <!-- Edit / delete at the row's far end, as everywhere else (the count moves by the name). -->
      <div v-if="rowActions" class="row-acts" @click.stop @keydown.stop>
        <button type="button" class="act" data-hover-tip="Edit course" aria-label="Edit course" @click="emit('edit')">
          <DvIcon name="edit" :size="16" />
        </button>
        <button type="button" class="act del" data-hover-tip="Delete course" aria-label="Delete course" @click="askRemove">
          <DvIcon name="trash" :size="16" />
        </button>
      </div>
      <span v-if="!summaryOnly && !rowActions" class="count-slot">
        <span v-if="target.subTargets.length" class="count-tag">{{ target.subTargets.length }} placement {{ target.subTargets.length === 1 ? 'course' : 'courses' }}</span>
        <span v-else class="count-tag warn"><DvIcon name="warning" :size="12" />0 placement courses</span>
      </span>
      <AppIcon v-if="!summaryOnly" :name="open ? 'chevron-up' : 'chevron-down'" :size="22" class="chev sum-chev" />
    </div>

    <div v-if="open && !summaryOnly" class="body">
      <!-- Edit mode (wizard) -->
      <template v-if="editable && editing">
        <!-- No heading: the card is the main target and the table's headers name the placement targets. -->
        <SubTargetsEditor :sub-targets="target.subTargets" :show-errors="errors" :copy-sources="copySources" :stream="stream ?? 'ba'" />
        <p v-if="errors && !subsValid" class="err">Choose a course and fill in "Places available" for every placement course</p>
      </template>

      <!-- View mode: read-only table (also the summary / detail pages) -->
      <template v-else>
        <SubTargetsTable v-if="target.subTargets.length" :sub-targets="target.subTargets" :stream="stream ?? 'ba'" />
        <div v-if="editable && target.subTargets.length" class="view-actions">
          <button type="button" class="btn btn-soft" @click="startEdit">
            <DvIcon name="edit" :size="14" />
            {{ externalEdit ? 'Edit course' : 'Edit placement courses' }}
          </button>
        </div>
        <div v-if="!target.subTargets.length" class="empty-row">
          <p class="empty">
            <DvIcon name="warning" :size="15" />
            No placement courses set up for this course
          </p>
          <div v-if="editable" class="empty-acts">
            <CopyFromTarget v-if="!externalEdit" :sources="copySources ?? []" :existing="target.subTargets.map((x) => x.targetCode)" @copy="copyIn" />
            <button type="button" class="dv-add" @click="add">
              <AppIcon name="plus" :size="16" />
              Add placement course
            </button>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>

<style scoped>
.dt-info {
  display: inline-block !important;
  vertical-align: -2px;
  color: var(--c-muted);
  cursor: help;
}
.mt {
  background: #fff;
  border: 1px solid #d3ddf3;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.05);
  overflow: hidden;
}
/* The open target (like an open basket on the intake rule page): light blue header, blue frame; its
   placement targets below on white, across the card's full width. */
.mt.open:not(.compact) {
  border-color: #9db8f2;
  box-shadow: 0 0 0 1px #9db8f2;
}
.mt.open:not(.compact) .head {
  background: #eef3fe;
}
/* Layout comes from the shared .bk-grid (intake rules.css). */
.head {
  width: 100%;
  padding: 14px 18px;
  text-align: start;
}
.count-slot {
  display: flex;
  justify-content: center;
}
.head {
  cursor: pointer;
}
.head.static {
  cursor: default;
}
.head:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: -2px;
  border-radius: 8px;
}
.body :deep(.add-row) .save {
  height: 36px;
}
.view-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
.empty-acts {
  display: flex;
  align-items: center;
  gap: 10px;
}
.empty-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}
.err {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--c-danger);
}
.title {
  min-width: 0;
  padding-inline-end: 16px;
  display: flex;
  align-items: center;
  gap: 12px;
}
.title-text {
  flex: 1;
  min-width: 0;
}
/* Edit / delete in the row's far column (where the placement-targets count otherwise sits). */
.row-acts {
  position: relative;
  grid-column: 7;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.row-acts .confirm {
  position: absolute;
  inset-inline-end: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 16px rgba(7, 25, 56, 0.14);
  white-space: nowrap;
}
.confirm-q {
  font-size: 13px;
  margin-inline-end: 4px;
}
.btn.sm {
  height: 28px;
  padding: 0 12px;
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
.title h3 {
  display: flex;
  align-items: baseline;
  min-width: 0;
  /* As on the intake rule page's target rows. */
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
}
/* One line: a long name is cut off with "…" (full name on hover) instead of wrapping word by word. */
.title .nm {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.title small {
  flex-shrink: 0;
  margin-inline-start: 8px;
  font-size: 14px;
  font-weight: 400;
  color: var(--c-muted);
}
.note {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 13px;
  color: var(--c-muted-2);
}
.note span {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  max-width: 360px;
}
.dv-stats .dv-stat {
  padding: 0 14px;
  color: var(--c-text);
}
.chev {
  color: var(--c-text);
}
.body {
  border-top: 1px solid #e3e9f6;
}
/* View mode: the read-only table edge to edge (as on the intake rule page). */
.body :deep(.st-card) {
  border: 0;
  border-radius: 0;
}
.body :deep(.st-card th:first-child),
.body :deep(.st-card td:first-child) {
  padding-inline-start: 18px;
}
.view-actions,
.empty-row {
  padding: 12px 18px;
  border-top: 1px solid #eef1f7;
}
.view-actions {
  margin-top: 0;
}
/* Edit mode: the editor on white, with room around it. */
.body > .dv-section-head,
.body > .err,
.body > :deep(.subs),
.body > :deep(.add-row) {
  margin-inline: 18px;
}
.body > .dv-section-head {
  margin-top: 16px;
}
.body > :deep(.add-row) {
  margin-block: 14px 16px;
}
.body > .err {
  margin-bottom: 14px;
}
.notes {
  max-width: 220px;
}
.empty {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--c-danger);
}
/* Compact summary row (basket step): one tight line per target instead of a full card. */
.compact {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
.compact .head {
  min-height: 0;
  padding: 10px 0;
  gap: 16px;
}
.compact .title h3 {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0;
}
.compact .title small {
  font-size: 12px;
}
.compact .note {
  margin-top: 2px;
  font-size: 12px;
}
.compact .dv-stats .dv-stat {
  padding: 0 12px;
  gap: 2px;
  font-size: 12px;
}
.compact .dv-stat b {
  font-size: 14px;
}
.compact .dv-stat .code {
  font-size: 12px;
}
</style>
