<script setup lang="ts">
// A main target on the summary / detail page (design "List with level labels"): one indented row
// (the level is named once above the rows), and when open its placement targets as a table one level further in.
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import SubTargetsTable from './SubTargetsTable.vue'
import NoteLine from './NoteLine.vue'
import { STREAMS, findTarget, type Stream, type MainTarget, type LiveRow, type Basket } from '@/data/intakeRules'

const props = defineProps<{
  target: MainTarget
  open: boolean
  // The source target the reader opened (outside baskets): blue background and frame, like a basket.
  focused?: boolean
  // When set, an empty target links back to the wizard step where its placement targets are set.
  fixLabel?: string
  // Placed so far per placement target: the quota column becomes "placed / quota" with a meter.
  quotas?: Record<string, number>
  // The day's numbers (today's and past intake rules): with them, the basket shows its arrivals.
  live?: Record<string, LiveRow>
  // A regular officer: the target's fields, no numbers and no quotas.
  regular?: boolean
  // The basket it's in (BA): its arrival / transfer forecasts mark the target's bars.
  basket?: Basket
  // The stream sets the placement-target columns, and the word for the confirmed.
  stream?: Stream
}>()
const emit = defineEmits<{ toggle: []; fix: [] }>()

const info = computed(() => findTarget(props.target.targetCode))
const div = computed<Stream>(() => props.stream ?? 'ba')
const stabWord = computed(() => STREAMS[div.value].stabWord)
// The day's numbers (today's and past intake rules), for the desk lead only.
const lv = computed(() => (props.regular ? undefined : props.live?.[props.target.id]))
// The other streams get the day's numbers as columns; grad gets two progress cells in the row
// (arrived, interviewed — each against its forecast) and the rest in a strip when the target opens.
const liveCols = computed(() => !!lv.value && div.value !== 'grad')
const gradLive = computed(() => !!lv.value && div.value === 'grad')
// The row's grid on the day: BA shares its basket's, prep and grad have their own.
// The placement-targets count sits in its own column by the chevron, in every stream and state
// (in BA on the day, under the basket's Interviewed).
const countInSlot = computed(() => true)
const gridClass = computed(() =>
  !lv.value ? {} : div.value === 'grad' ? { 'live-w': true } : div.value === 'prep' ? { 'live-n': true } : { live: true },
)
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)
const stabOf = computed(() => info.value?.stabilized ?? 0)
const fromPct = (p: number | null | undefined) => Math.round((stabOf.value * (Number(p) || 0)) / 100)
// The day's numbers in the row, as progress cells: the figure, its forecast, and a thin bar with a
// mark at the forecast. grad: arrived and interviewed (out of the stabilized, against the target's
// forecasts). BA: arrived (out of the stabilized) and transferred (out of those who arrived), against
// the basket's forecasts when in a basket. prep: arrived.
interface Prog {
  label: string
  value: number
  of: number
  ofText: string
  exp: number | null
  expLabel: string
  /** How the forecast reads: a number (grad), or the basket's percentage (BA). */
  expText?: string
  /** Reaching the forecast is good news (arrivals, interviews) — the bar turns green. */
  good: boolean
  wide?: boolean
}
const progress = computed(() => {
  const l = lv.value
  if (!l) return []
  const stab = l.stabilized
  let list: Prog[]
  if (div.value === 'grad')
    list = [
      { label: 'Arrived', value: l.arrived, of: stab, ofText: `${stab}`, exp: fromPct(props.target.arrivalPct), expLabel: 'exp. uptake', good: true },
      { label: 'Interviewed', value: l.interviewed, of: stab, ofText: '', exp: fromPct(props.target.interviewPct), expLabel: 'exp. interviews', good: true },
    ]
  else if (div.value === 'prep')
    list = [{ label: 'Arrived', value: l.arrived, of: stab, ofText: `${stab}`, exp: null, expLabel: '', good: true }]
  else {
    const b = props.basket
    const expArr = b ? Math.round((stab * (Number(b.arrivalPct) || 0)) / 100) : null
    list = [
      { label: 'Arrived', value: l.arrived, of: stab, ofText: `${stab}`, exp: expArr, expLabel: 'exp. uptake', expText: b ? `${b.arrivalPct ?? 0}%` : undefined, good: true },
      {
        label: 'Transferred',
        value: l.transferred,
        of: l.arrived,
        ofText: '',
        exp: b ? Math.round((l.arrived * (Number(b.transferPct) || 0)) / 100) : null,
        expLabel: 'exp. transfer',
        expText: b ? `${b.transferPct ?? 0}%` : undefined,
        good: false,
      },
    ]
  }
  return list.map((m) => ({
    ...m,
    fill: Math.min(100, pct(m.value, m.of)),
    tick: m.exp == null ? null : Math.min(100, pct(m.exp, m.of)),
    ahead: m.good && m.exp != null && m.value >= m.exp,
    tip:
      `${m.label}: ${m.value} out of ${m.of} ${m.label === 'Transferred' ? 'who arrived' : stabWord.value.toLowerCase()}` +
      (m.exp == null ? '' : ` · ${m.expLabel} ${m.expText ?? m.exp}`),
  }))
})
// grad, when the target opens: plans and forecasts (the intake rule's), then the day's other numbers.
const gradStrip = computed(() => {
  if (div.value !== 'grad' || props.regular) return []
  const l = lv.value
  const items: { key: string; label: string; value: string | number; tip?: string }[] = [
    { key: 'plan', label: 'Places', value: props.target.plans ?? 0 },
    { key: 'plan', label: 'Exp. uptake', value: `${fromPct(props.target.arrivalPct)} (${props.target.arrivalPct ?? 0}%)`, tip: 'A share of the course\'s confirmed enrolments' },
    { key: 'plan', label: 'Exp. interviews', value: `${fromPct(props.target.interviewPct)} (${props.target.interviewPct ?? 0}%)`, tip: 'A share of the course\'s confirmed enrolments' },
  ]
  if (l)
    items.push(
      { key: 'transfer', label: 'Transferred (placed)', value: l.transferred, tip: 'Placed into the course on the intake rule\'s date' },
      {
        key: 'unverified',
        label: 'Not verified',
        value: l.unverified,
        tip: 'Task 0307 (data verification) is open, queued or in progress. Anyone who also has an admissions interview open is counted under "Waiting for interview".',
      },
      { key: 'waiting', label: 'Waiting for interview', value: l.waiting, tip: 'Task 0321 (postgraduate admissions interview) is open, queued or in progress, even if verification is still open.' },
    )
  return items
})
</script>

<template>
  <div class="tr" :class="{ open, focused: open && focused }" :data-target="target.id">
    <div
      class="row sum-grid"
      :class="gridClass"
      role="button"
      tabindex="0"
      :aria-expanded="open"
      @click="emit('toggle')"
      @keydown.enter.self="emit('toggle')"
    >
      <div class="name">
        <h4>
          <span class="nm">{{ info?.name ?? 'No course chosen' }}</span>
          <small>{{ target.targetCode }}</small>
          <template v-if="!countInSlot">
          <span v-if="target.subTargets.length" class="count-tag">{{ target.subTargets.length }} placement {{ target.subTargets.length === 1 ? 'course' : 'courses' }}</span>
          <span v-else class="count-tag warn"><DvIcon name="warning" :size="12" />0 placement courses</span>
          </template>
        </h4>
        <NoteLine v-if="target.notes" :text="target.notes" @click.stop />
      </div>
      <dl class="sum-stat">
        <dt>Faculty</dt>
        <dd :data-tip="info ? `${info.profession} ${info.professionCode}` : undefined">{{ info?.profession ?? '-' }}<span class="code">{{ info?.professionCode }}</span></dd>
      </dl>
      <!-- Placement type (in grad, the population) and Transfer target: a regular officer sees them too (the
           client's answer after 24.11). -->
      <dl v-if="div !== 'prep'" class="sum-stat">
        <dt>
          Placement type
          <AppIcon v-if="div === 'grad'" name="info" :size="12" class="dt-info" data-hover-tip="Population" />
        </dt>
        <dd>{{ target.placementType || '-' }}</dd>
      </dl>
      <span v-else />
      <dl class="sum-stat"><dt>Transfer target</dt><dd>{{ target.transferTarget || '-' }}</dd></dl>
      <span v-if="regular" />
      <!-- On the day: progress cells (the figure, its forecast, a bar with a mark at the forecast; green
           once arrivals / interviews reach it). prep leaves the two columns after it empty. -->
      <template v-else-if="lv">
        <dl v-for="m in progress" :key="m.label" class="sum-stat prog" :class="{ wide: m.wide }" :data-hover-tip="m.tip">
          <dt>{{ m.label }}</dt>
          <dd>
            <span class="prog-fig"
              ><b>{{ m.value }}</b><template v-if="m.ofText"> / {{ m.ofText }} <span class="prog-pct">({{ m.fill }}%)</span></template></span
            >
            <span v-if="m.exp != null" class="prog-exp">Exp. {{ m.expText ?? m.exp }}</span>
          </dd>
          <span class="prog-bar" :class="{ ahead: m.ahead }">
            <span class="prog-fill" :style="{ width: `${m.fill}%` }" />
            <span v-if="m.tick != null" class="prog-tick" :style="{ insetInlineStart: `${m.tick}%` }" />
          </span>
        </dl>
      </template>
      <dl v-else class="sum-stat"><dt>{{ stabWord }}</dt><dd>{{ info?.stabilized ?? 0 }}</dd></dl>
      <span v-if="countInSlot" class="count-slot">
        <span v-if="target.subTargets.length" class="count-tag">{{ target.subTargets.length }} placement {{ target.subTargets.length === 1 ? 'course' : 'courses' }}</span>
        <span v-else class="count-tag warn"><DvIcon name="warning" :size="12" />0 placement courses</span>
      </span>
      <AppIcon :name="open ? 'chevron-up' : 'chevron-down'" :size="20" class="sum-chev" />
    </div>

    <div v-if="open" class="subs sum-grid" :class="gridClass">
      <!-- grad: the target's other numbers, in a strip above its placement targets -->
      <!-- grad: the target's plan (the intake rule's numbers) and, on the day, the open cases -->
      <div v-if="gradStrip.length" class="w-strip sum-span">
        <div class="w-group">
          <span v-for="f in gradStrip.filter((x) => x.key === 'plan')" :key="f.label" class="kv" :data-hover-tip="f.tip">
            {{ f.label }} <b>{{ f.value }}</b>
          </span>
        </div>
        <div v-if="gradStrip.some((x) => x.key !== 'plan')" class="w-group now">
          <span
            v-for="f in gradStrip.filter((x) => x.key !== 'plan')"
            :key="f.label"
            class="pill"
            :class="f.key"
            :data-hover-tip="f.tip"
          >
            <span v-if="f.key !== 'transfer'" class="dot" />{{ f.label }} <b>{{ f.value }}</b>
          </span>
        </div>
      </div>
      <SubTargetsTable
        v-if="target.subTargets.length"
        class="sum-span"
        :sub-targets="target.subTargets"
        :stream="stream ?? 'ba'"
        :quotas="regular ? undefined : quotas"
        :regular="regular"
      />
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
/* grad, an open target: its other numbers in one quiet strip (label over value), the open cases
   with their status dot. */
.w-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 28px;
  margin: 0;
  padding: 12px 18px;
  border-top: 1px solid #e3e9f6;
  background: #fff;
  font-size: 13px;
}
.w-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 16px;
}
.w-group.now {
  margin-inline-start: auto;
  gap: 6px 8px;
}
.kv {
  color: var(--c-muted-2);
  white-space: nowrap;
  cursor: default;
}
.kv b,
.pill b {
  margin-inline-start: 2px;
  font-weight: 700;
  color: var(--c-text);
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 10px;
  border-radius: 10px;
  background: #eef1f6;
  color: var(--c-muted-2);
  white-space: nowrap;
  cursor: default;
}
.pill.unverified {
  background: #fdf0cf;
  color: #8a6100;
}
.pill.waiting {
  background: #fde3d6;
  color: #a8441a;
}
.pill .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.pill.unverified .dot {
  background: #eda100;
}
.pill.waiting .dot {
  background: #d95926;
}
/* Each target (its row and its placement targets) is its own white card, apart from the next. */
.tr {
  border: 1px solid #d3ddf3;
  border-radius: 10px;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.05);
}
.tr + .tr {
  margin-top: 12px;
}
/* The opened source target (outside baskets) reads like an open basket: light blue with a soft blue
   frame; its details and placement targets stay white. */
.tr.focused {
  border-color: #9db8f2;
  box-shadow: 0 0 0 1px #9db8f2;
}
.tr.focused .row {
  background: #eef3fe;
}
.tr.focused .row :deep(.prog-bar) {
  background: #fff;
}
/* The open target's placement targets: the table across the target's full width, right under its
   row — no frame, no margins, only its soft header row. */
.tr.open .subs {
  display: block;
  padding: 0;
}
.tr.open .subs > .empty {
  margin: 0;
  padding: 12px 18px;
  border-top: 1px solid #e3e9f6;
}
.subs :deep(.st-card) {
  border: 0;
  border-top: 1px solid #e3e9f6;
  border-radius: 0;
}
.subs :deep(.st-card th:first-child),
.subs :deep(.st-card td:first-child) {
  padding-inline-start: 18px;
}
.subs :deep(.st-card th:last-child),
.subs :deep(.st-card td:last-child) {
  padding-inline-end: 18px;
}
.tr.open .subs .dv-table th {
  border-bottom-color: #e6ebf7;
}
.tr.open .subs .dv-table td {
  border-bottom-color: #edf0f8;
}
/* Same grid as the basket header; the hierarchy shows in the label, indented one step in. */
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
.dt-info {
  display: inline-block !important;
  vertical-align: -2px;
  color: var(--c-muted);
  cursor: help;
}
.row .name {
  grid-column: 2;
}
.count-slot {
  display: flex;
  justify-content: center;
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
/* Level 3: the placement targets, from the name column to the chevron. */
.subs {
  padding-top: 0;
}
.subs .dv-table {
  font-size: 14px;
}
/* Placed / quota with a thin meter: blue, amber when close (80%+), green when full (the goal reached). */
.quota-cell {
  white-space: nowrap;
}
.q-fig {
  font-variant-numeric: tabular-nums;
}
.q-fig.full b {
  color: #0a7d0a;
}
.q-meter {
  display: block;
  width: 64px;
  height: 4px;
  margin-top: 4px;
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
