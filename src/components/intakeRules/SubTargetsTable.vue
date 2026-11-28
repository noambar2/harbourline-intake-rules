<script setup lang="ts">
// A main target's placement targets as a read-only table, with the columns of its stream
// (spec 13.2): BA — profession, quota, conditions, notes; grad — profession, quota, season,
// conditions, follow-up, study frame, who can place, notes; prep — profession, quota, notes.
// The profession sits under the target's name (one cell), so the rest get the room. With `quotas`,
// the quota column shows placed / quota with a thin meter and its state (today's and past
// intake rules). `regular`: a regular officer doesn't see how many can be placed.
import { computed } from 'vue'
import ConditionChips from './ConditionChips.vue'
import DvIcon from './DvIcon.vue'
import { findTarget, quotaState, subColumns, type Stream, type SubTarget } from '@/data/intakeRules'

const props = defineProps<{ subTargets: SubTarget[]; stream: Stream; quotas?: Record<string, number>; regular?: boolean }>()
const cols = computed(() => {
  // A regular officer doesn't see the quota, nor (grad) the season, follow-up, study frame and who can place.
  const hidden = props.regular ? ['quantity', 'season', 'followUp', 'base', 'whoCanPlace'] : []
  const all = subColumns(props.stream).filter((c) => !hidden.includes(c.key))
  const prof = all.find((c) => c.key === 'profession')
  return all
    .filter((c) => c.key !== 'profession')
    .map((c) => (c.key === 'target' && prof ? { ...c, width: `${parseFloat(c.width) + parseFloat(prof.width)}%` } : c))
})
const text = (s: SubTarget, key: string) => {
  const v = (s as unknown as Record<string, unknown>)[key]
  return v == null || v === '' ? '' : String(v)
}
const placed = (s: SubTarget) => props.quotas?.[s.id] ?? 0
const state = (s: SubTarget) => quotaState(placed(s), Number(s.quantity) || 0)
const stateText = (s: SubTarget) => {
  const left = (Number(s.quantity) || 0) - placed(s)
  // Placing past the quota isn't blocked (parallel interviews); it's shown as an overrun.
  if (state(s) === 'over') return `Over by ${-left}`
  if (state(s) === 'behind') return 'Not yet placed'
  return state(s) === 'full' ? 'Filled' : `${Math.max(0, left)} left`
}
</script>

<template>
  <div class="st-card">
    <table class="dv-table subs-table div-table">
      <colgroup>
        <col v-for="c in cols" :key="c.key" :style="{ width: c.width }" />
      </colgroup>
      <thead>
        <tr>
          <th v-for="c in cols" :key="c.key" :class="{ quota: c.key === 'quantity' }">
            {{ c.key === 'quantity' && quotas ? 'Placed / quota' : c.key === 'target' ? 'Placement course · faculty' : c.label }}
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="s in subTargets" :key="s.id">
          <td v-for="c in cols" :key="c.key" :class="[`c-${c.key}`, { quota: c.key === 'quantity' }]">
            <template v-if="c.key === 'target'">
              <span class="t-name">{{ findTarget(s.targetCode)?.name ?? s.targetCode }}</span>
              <span v-if="findTarget(s.targetCode)" class="t-prof">
                {{ findTarget(s.targetCode)?.profession }} · {{ findTarget(s.targetCode)?.professionCode }}
              </span>
            </template>
            <ConditionChips v-else-if="c.key === 'conditions'" :conditions="s.conditions" />
            <template v-else-if="c.key === 'quantity' && quotas">
              <span class="q-fig" :class="state(s)"
                ><DvIcon v-if="state(s) === 'over'" name="warning" :size="13" class="over-ico" /><b>{{ placed(s) }}</b> / {{ s.quantity ?? 0 }}</span
              >
              <span class="q-meter" :class="state(s)" :data-hover-tip="`${placed(s)} placed out of a quota of ${s.quantity ?? 0}`">
                <span :style="{ width: `${Math.min(100, (placed(s) / (Number(s.quantity) || 1)) * 100)}%` }" />
              </span>
              <span class="q-state" :class="state(s)">{{ stateText(s) }}</span>
            </template>
            <b v-else-if="c.key === 'quantity'" class="qty">{{ s.quantity ?? '—' }}</b>
            <template v-else-if="text(s, c.key)">{{ text(s, c.key) }}</template>
            <span v-else class="empty">—</span>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
/* A white card: a soft header row, roomy rows, the target's name leading each row. */
.st-card {
  border: 1px solid #e3e9f6;
  border-radius: 8px;
  background: #fff;
  overflow: hidden;
}
/* Column widths come from the colgroup, per stream. */
.div-table th {
  width: auto !important;
}
.st-card .dv-table th {
  height: 34px;
  background: #f5f7fc;
  border-bottom: 1px solid #e3e9f6;
  font-size: 12px;
  font-weight: 600;
  color: var(--c-muted-2);
}
.st-card .dv-table td {
  padding: 10px 12px;
  border-bottom-color: #eef1f7;
  font-size: 14px;
  color: var(--c-text);
}
.st-card .dv-table tbody tr:hover td {
  background: #fafbff;
}
.t-name {
  display: block;
  font-weight: 600;
  color: var(--c-text);
}
.t-prof {
  display: block;
  margin-top: 1px;
  font-size: 12px;
  color: var(--c-muted);
}
.st-card .dv-table td.c-notes {
  font-size: 13px;
  color: var(--c-muted-2);
}
.empty {
  color: #c4c9d6;
}
.qty {
  font-weight: 600;
}
.quota {
  white-space: nowrap;
}
.q-fig {
  font-variant-numeric: tabular-nums;
  color: var(--c-muted-2);
}
.q-fig b {
  font-size: 15px;
  color: var(--c-text);
}
.q-fig.near b {
  color: #b07a00;
}
.q-fig.over b {
  color: #c4361b;
}
.over-ico {
  display: inline-block;
  margin-inline-end: 3px;
  vertical-align: -2px;
  color: #e0452b;
}
.q-meter.over {
  background: #ffe1d9;
}
.q-meter.over span {
  background: #e0452b;
}
.q-state.over {
  color: #c4361b;
  font-weight: 600;
}
.q-fig.full b {
  color: #0a7d0a;
}
.q-meter {
  display: block;
  width: 72px;
  height: 4px;
  margin-top: 5px;
  border-radius: 2px;
  background: #e3ebfd;
  overflow: hidden;
}
.q-meter span {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--c-primary);
}
.q-meter.near {
  background: #fdf0cf;
}
.q-meter.near span {
  background: #fab219;
}
.q-meter.full {
  background: #dcf2dc;
}
.q-meter.full span {
  background: #0ca30c;
}
.q-state {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  color: var(--c-muted);
}
.q-state.behind {
  color: #a8441a;
}
.q-state.near {
  color: #8a6100;
}
.q-state.full {
  color: #0a7d0a;
  font-weight: 600;
}
</style>
