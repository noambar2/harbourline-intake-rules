<script setup lang="ts">
// A main course on the summary / detail page (design "List with level labels"): one indented row
// with a "Main course" label, and when open its placement courses as a table one level further in.
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import ConditionChips from './ConditionChips.vue'
import NoteLine from './NoteLine.vue'
import { findTarget, type MainTarget } from '@/data/directives'

const props = defineProps<{
  target: MainTarget
  open: boolean
  // When set, an empty course links back to the wizard step where its placement courses are set.
  fixLabel?: string
}>()
const emit = defineEmits<{ toggle: []; fix: [] }>()

const info = computed(() => findTarget(props.target.targetCode))
</script>

<template>
  <div class="tr" :class="{ open }" :data-target="target.id">
    <div
      class="row sum-grid"
      role="button"
      tabindex="0"
      :aria-expanded="open"
      @click="emit('toggle')"
      @keydown.enter.self="emit('toggle')"
    >
      <span class="level">Main course</span>
      <div class="name">
        <h4>
          <span class="nm">{{ info?.name ?? 'No course chosen' }}</span>
          <small>{{ target.targetCode }}</small>
        </h4>
        <NoteLine v-if="target.notes" :text="target.notes" @click.stop />
      </div>
      <dl class="sum-stat">
        <dt>Faculty</dt>
        <dd :data-tip="info ? `${info.profession} ${info.professionCode}` : undefined">{{ info?.profession ?? '-' }}<span class="code">{{ info?.professionCode }}</span></dd>
      </dl>
      <dl class="sum-stat"><dt>Placement type</dt><dd>{{ target.placementType || '-' }}</dd></dl>
      <dl class="sum-stat"><dt>Transfer target</dt><dd>{{ target.evacTarget || '-' }}</dd></dl>
      <dl class="sum-stat"><dt>Confirmed</dt><dd>{{ info?.stabilized ?? 0 }}</dd></dl>
      <dl class="sum-stat">
        <dt>Placement courses</dt>
        <dd v-if="target.subTargets.length">{{ target.subTargets.length }}</dd>
        <dd v-else class="warn"><DvIcon name="warning" :size="13" />0</dd>
      </dl>
      <AppIcon :name="open ? 'chevron-up' : 'chevron-down'" :size="20" class="sum-chev" />
    </div>

    <div v-if="open" class="subs sum-grid">
      <table v-if="target.subTargets.length" class="dv-table subs-table sum-span">
        <thead>
          <tr>
            <th>Placement course</th>
            <th>Faculty</th>
            <th>Places</th>
            <th>Eligibility</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="s in target.subTargets" :key="s.id">
            <td>{{ findTarget(s.targetCode)?.name ?? s.targetCode }}</td>
            <td>
              {{ findTarget(s.targetCode)?.profession }}
              <span class="code">{{ findTarget(s.targetCode)?.professionCode }}</span>
            </td>
            <td>{{ s.quantity ?? '-' }}</td>
            <td><ConditionChips :conditions="s.conditions" /></td>
            <td>{{ s.notes || '-' }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="empty sum-span">
        <DvIcon name="warning" :size="14" />
        No placement courses set up for this course
        <button v-if="fixLabel" type="button" class="fix" @click="emit('fix')">
          {{ fixLabel }}
          <AppIcon name="arrow-right" :size="14" />
        </button>
      </p>
    </div>
  </div>
</template>

<style scoped>
.tr + .tr {
  border-top: 1px solid var(--c-divider);
}
/* Only the open course's contents (its placement courses) are tinted; the row stays white. */
.tr.open .subs {
  background: #fafbff;
  /* Same space above and below the contents. */
  padding-block: 10px;
}
.tr.open .subs .dv-table th {
  border-bottom-color: #e6ebf7;
}
.tr.open .subs .dv-table td {
  border-bottom-color: #edf0f8;
}
/* Same grid as the course group header; the hierarchy shows in the label, indented one step in. */
.row {
  cursor: pointer;
  outline: none;
  background: #fff;
}
.row:hover {
  background: #fafbff;
}
.row:focus-visible {
  box-shadow: inset 0 0 0 2px var(--c-primary);
}
.level {
  justify-self: start;
  margin-inline-start: 20px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #f1f3f8;
  font-size: 11px;
  font-weight: 600;
  color: var(--c-muted-2);
}
.name {
  min-width: 0;
  padding-inline-end: 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
h4 {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--c-text);
}
.nm {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
h4 small {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 400;
  color: var(--c-muted);
}
.subs .code {
  font-size: 12px;
  color: var(--c-muted);
}
.warn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--c-danger);
}
/* Level 3: the placement courses, from the name column to the chevron. */
.subs {
  padding-top: 0;
}
.subs .dv-table {
  font-size: 14px;
}
.subs .dv-table td {
  padding: 8px 12px;
}
.fix {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  /* Pushed to the far (right) end of the row, away from the message. */
  margin-inline-start: auto;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
}
.fix:hover {
  text-decoration: underline;
}
.empty {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  padding: 6px 0;
  font-size: 13px;
  color: var(--c-danger);
}
</style>
