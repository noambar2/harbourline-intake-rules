<script setup lang="ts">
// Intake day control (desk leads): the day's numbers, per stream.
//   Undergraduate — Arrived (of the confirmed), Interviewed (of those who arrived), and the quotas.
//   Postgraduate  — Arrived next to its forecast, Interviewed next to its forecast (places are in the courses' header),
//                   what's still open (not verified / waiting for the interview) and Transferred (placed in a course); quotas.
//   Pathways      — Confirmed, Arrived, and the quotas.
// Mock numbers until SAP is connected.
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import QuotaBrowser, { type QuotaPath } from './QuotaBrowser.vue'
import { TODAY, streamOf, quotaState, type IntakeRule, type LiveStats } from '@/data/intakeRules'

const props = defineProps<{ d: IntakeRule; stats: LiveStats }>()
const div = computed(() => streamOf(props.d))
const grad = computed(() => div.value === 'grad')

const live = computed(() => props.d.date === TODAY)
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)
const fmt = (n: number) => n.toLocaleString('en-AU')

// Refresh on demand: pulls the latest from SAP (in the mockup, a short spin and a new time).
const nowTime = () => new Date().toTimeString().slice(0, 5)
const updatedAt = ref(nowTime())
const refreshing = ref(false)
function refresh() {
  refreshing.value = true
  setTimeout(() => {
    updatedAt.value = nowTime()
    refreshing.value = false
  }, 700)
}

// Half-circle gauge: an arc over the top, filling from the left (LTR start).
const GAUGE = 'M8 50 A42 42 0 0 1 92 50'
const GL = Math.PI * 42

interface Tile {
  label: string
  value: number
  /** A ratio tile: its value out of `of`, named by `ofText`. */
  of?: number
  ofText?: string
  primary?: boolean
  /** The forecast beside it (graduate stream). */
  expected?: { label: string; value: number; tip: string }
}
const tiles = computed<Tile[]>(() => {
  const s = props.stats
  if (div.value === 'grad')
    return [
      {
        label: 'Arrived',
        value: s.arrived,
        of: s.stabilized,
        ofText: `${fmt(s.stabilized)} confirmed`,
        primary: true,
        expected: { label: 'Exp. uptake', value: s.expArrival, tip: `The forecasts of all source courses added up: ${pct(s.expArrival, s.stabilized)}% of the confirmed` },
      },
      {
        label: 'Interviewed',
        value: s.interviewed,
        of: s.arrived,
        ofText: `${fmt(s.arrived)} who arrived`,
        expected: { label: 'Exp. interviews', value: s.expInterview, tip: `The forecasts of all source courses added up: ${pct(s.expInterview, s.stabilized)}% of the confirmed` },
      },
    ]
  if (div.value === 'prep')
    return [
      { label: 'Arrived', value: s.arrived, of: s.stabilized, ofText: `${fmt(s.stabilized)} confirmed`, primary: true },
      // Placed out of all the quotas (the prep stream has only arrivals and quotas).
      { label: 'Placed', value: s.placed, of: totalQuota.value, ofText: `total quotas of ${fmt(totalQuota.value)}` },
    ]
  return [
    { label: 'Arrived', value: s.arrived, of: s.stabilized, ofText: `${fmt(s.stabilized)} confirmed`, primary: true },
    { label: 'Interviewed', value: s.interviewed, of: s.arrived, ofText: `${fmt(s.arrived)} who arrived` },
  ]
})

const totalQuota = computed(() =>
  [...props.d.baskets.flatMap((b) => b.targets), ...props.d.rest].flatMap((t) => t.subTargets).reduce((sum, x) => sum + (Number(x.quantity) || 0), 0),
)

// The open cases (and in the graduate stream, who got a program), with how each is counted (in the tooltip).
// Undergraduate: Waiting for interview / Not verified; postgraduate adds Transferred (placed in a course).
const statusRows = computed(() =>
  grad.value
    ? gradStatus.value
    : [
        {
          key: 'unverified',
          label: 'Not verified',
          value: props.stats.unverified,
          tip: 'Checked in at the faculty with data verification open, queued or in progress. Anyone who also has an admissions interview open is counted under "Waiting for interview".',
        },
        {
          key: 'waiting',
          label: 'Waiting for interview',
          value: props.stats.waiting,
          tip: 'Checked in at the faculty with task 0312 (admissions interview) open, queued or in progress, even if verification is still open.',
        },
      ],
)
const gradStatus = computed(() => [
  {
    key: 'unverified',
    label: 'Not verified',
    value: props.stats.unverified,
    tip: 'Checked in at the faculty with task 0307 (data verification) open, queued or in progress. Anyone who also has an admissions interview open is counted under "Waiting for interview".',
  },
  {
    key: 'waiting',
    label: 'Waiting for interview',
    value: props.stats.waiting,
    tip: 'Checked in at the faculty with task 0321 (postgraduate admissions interview) open, queued or in progress, even if verification is still open.',
  },
  {
    key: 'transferred',
    label: 'Transferred (placed in a course)',
    value: props.stats.transferred,
    tip: 'Placed into a course on the intake rule\'s date.',
  },
])

// Quota badges, one per state, in the client's order (they add up to all placement programs).
type QState = 'near' | 'full' | 'behind' | 'over' | 'ok'
const quotaStates = computed(() => {
  const list: string[] = []
  for (const t of [...props.d.baskets.flatMap((b) => b.targets), ...props.d.rest])
    for (const s of t.subTargets)
      list.push(quotaState(props.stats.quotas[s.id] ?? 0, Number(s.quantity) || 0, props.stats.dayProgress))
  return list
})
const countOf = (st: QState) => quotaStates.value.filter((x) => x === st).length
// Where the quotas list is (shared by the panel and its popup), and the popup.
const quotaPath = ref<QuotaPath>({})
const quotasOpen = ref(false)
</script>

<template>
  <section class="stats">
    <header class="stats-head">
      <h2>Intake day control</h2>
      <span class="live">
        <button
          v-if="live"
          type="button"
          class="refresh"
          :class="{ spinning: refreshing }"
          aria-label="Refresh the data"
          :disabled="refreshing"
          @click="refresh"
        >
          <AppIcon name="refresh" :size="16" />
        </button>
        {{ live ? (refreshing ? 'Refreshing from SAP…' : `Live from SAP · updated at ${updatedAt}`) : 'Final figures for the intake day' }}
      </span>
    </header>

    <div class="board" :class="div">
      <div class="kpis">
        <div v-for="k in tiles" :key="k.label" class="kpi tile" :class="{ primary: k.primary, plain: k.of == null }">
          <div class="kpi-text">
            <span class="kpi-label">{{ k.label }}</span>
            <b class="kpi-value">{{ fmt(k.value) }}</b>
            <span v-if="k.ofText" class="kpi-sub">out of <strong>{{ k.ofText }}</strong></span>
            <span v-if="k.expected" class="kpi-exp tipped" :data-hover-tip="k.expected.tip">
              {{ k.expected.label }} <strong>{{ fmt(k.expected.value) }}</strong>
              <span class="exp-pct">({{ pct(k.expected.value, stats.stabilized) }}%)</span>
            </span>
          </div>
          <svg
            v-if="k.of != null"
            viewBox="0 0 100 58"
            class="gauge"
            role="meter"
            :aria-label="`${k.label} out of ${k.ofText}`"
            :aria-valuenow="pct(k.value, k.of)"
            aria-valuemin="0"
            aria-valuemax="100"
            :data-hover-tip="`${k.label}: ${fmt(k.value)} out of ${k.ofText}`"
          >
            <path :d="GAUGE" class="gauge-track" />
            <path :d="GAUGE" class="gauge-fill" :stroke-dasharray="`${(Math.min(100, pct(k.value, k.of)) / 100) * GL} ${GL}`" />
            <text x="50" y="49" class="gauge-pct">{{ pct(k.value, k.of) }}%</text>
          </svg>
        </div>
      </div>

      <!-- Graduate / bachelor's: still open (and in graduate, who got a program) -->
      <div v-if="div !== 'prep'" class="panel status">
        <h3>
          Arrivals status <small>{{ fmt(stats.arrived) }} arrived</small>
        </h3>
        <ul class="status-list">
          <li v-for="s in statusRows" :key="s.key">
            <div class="meter-text">
              <span class="name tipped" :data-hover-tip="s.tip">{{ s.label }}</span>
              <span class="fig"><b>{{ fmt(s.value) }}</b> · {{ pct(s.value, stats.arrived) }}%</span>
            </div>
            <div class="meter" :class="s.key">
              <span class="fill" :style="{ width: `${Math.min(100, pct(s.value, stats.arrived))}%` }" />
            </div>
          </li>
        </ul>
      </div>

      <!-- Quotas, level by level -->
      <div id="st-quotas" class="panel quotas">
        <h3>
          Quotas
          <small>
            <!-- The client's order: not yet placed, in progress, approaching, over quota, filled. -->
            <span v-if="countOf('behind')" class="q-badge behind">{{ countOf('behind') }} not yet placed</span>
            <span v-if="countOf('ok')" class="q-badge ok">{{ countOf('ok') }} in progress</span>
            <span class="q-badge near">{{ countOf('near') }} approaching</span>
            <span v-if="countOf('over')" class="q-badge over"><DvIcon name="warning" :size="12" />{{ countOf('over') }} over quota</span>
            <span class="q-badge full"><AppIcon name="check" :size="12" />{{ countOf('full') }} filled</span>
          </small>
          <button type="button" class="expand" aria-label="Expand, with search and filters" @click="quotasOpen = true">
            <AppIcon name="expand" :size="18" />
          </button>
        </h3>
        <QuotaBrowser v-model:path="quotaPath" :d="d" :stats="stats" />
      </div>
    </div>

    <!-- The quotas, larger, with search and filters; it opens where the panel was. -->
    <div v-if="quotasOpen" class="dv-overlay" @click.self="quotasOpen = false" @keydown.esc="quotasOpen = false">
      <div class="dv-modal q-modal" role="dialog" aria-modal="true" aria-labelledby="q-modal-title">
        <header class="q-modal-head">
          <h2 id="q-modal-title">Quotas</h2>
          <!-- The quota browser's state filter (with counts) moves up here. -->
          <div id="q-filter-slot" class="q-filter-slot" />
          <button type="button" class="close" aria-label="Close" @click="quotasOpen = false">
            <AppIcon name="close" :size="20" />
          </button>
        </header>
        <div class="q-modal-body">
          <QuotaBrowser v-model:path="quotaPath" :d="d" :stats="stats" expanded />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.stats {
  --meter-track: #e3ebfd;
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 28px;
}
.stats-head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.stats-head h2 {
  font-size: 20px;
  font-weight: 500;
  color: var(--c-primary-dark);
}
.live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--c-muted);
}
.refresh {
  display: flex;
  padding: 4px;
  border-radius: 50%;
  color: var(--c-primary);
}
.refresh:hover:not(:disabled) {
  background: var(--c-primary-soft);
}
.refresh:disabled {
  cursor: default;
}
.refresh.spinning :deep(svg) {
  animation: spin 0.7s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Undergraduate / pathways: the tiles stacked on the left, the quotas beside them.
   Postgraduate: on the left half the two tiles and the open cases under them; the quotas on the right half,
   the full height. */
.board {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 16px;
  align-items: start;
}
.board .kpis {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
}
.board.grad,
.board.ba {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-areas:
    'kpis quotas'
    'status quotas';
  align-items: stretch;
}
.board.grad .kpis,
.board.ba .kpis {
  grid-area: kpis;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.board.grad .status,
.board.ba .status {
  grid-area: status;
}
/* The quotas take the full height beside the tiles and the open cases (without growing the rows),
   their list scrolling inside. */
.board.grad .quotas,
.board.ba .quotas {
  grid-area: quotas;
  height: 0;
  min-height: 100%;
  display: flex;
  flex-direction: column;
}
.board.grad .quotas :deep(.qb),
.board.ba .quotas :deep(.qb) {
  flex: 1;
  min-height: 0;
}
.board.grad .quotas :deep(.scroll),
.board.ba .quotas :deep(.scroll) {
  flex: 1;
  min-height: 0;
  max-height: none;
}

.kpi {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  min-height: 104px;
  padding: 14px 18px;
  border-radius: 10px;
  background: #fff;
}
/* The parent figure, styled like today's intakeRule card on the intakeRules page. */
.kpi.primary {
  background: linear-gradient(180deg, #f1f5ff 0%, #fff 70%);
  box-shadow: inset 0 0 0 2px var(--c-primary), 0 6px 20px rgba(0, 70, 254, 0.12);
}
.kpi-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.kpi-label {
  font-size: 13px;
  color: var(--c-muted-2);
}
.kpi-value {
  font-size: 26px;
  font-weight: 600;
  color: var(--c-text);
}
.kpi-sub,
.kpi-exp {
  font-size: 12px;
  color: var(--c-muted);
}
.kpi-sub strong,
.kpi-exp strong {
  font-weight: 700;
  color: var(--c-text);
}
.kpi-exp {
  margin-top: 4px;
  align-self: flex-start;
  padding: 1px 8px;
  border-radius: 10px;
  background: #eef3ff;
}
.exp-pct {
  color: var(--c-muted-2);
}
.gauge {
  flex-shrink: 0;
  width: 96px;
  height: 56px;
}
.gauge-track,
.gauge-fill {
  fill: none;
  stroke-width: 9;
  stroke-linecap: round;
}
.gauge-track {
  stroke: var(--meter-track);
}
.gauge-fill {
  stroke: var(--c-primary);
}
.gauge-pct {
  font-size: 18px;
  font-weight: 700;
  fill: var(--c-text);
  text-anchor: middle;
  direction: ltr;
}

.panel {
  padding: 18px 20px;
  border-radius: 10px;
  background: #fff;
}
.panel h3 {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;
  font-size: 15px;
  font-weight: 700;
  color: var(--c-text);
}
.panel h3 small {
  display: inline-flex;
  gap: 8px;
  font-size: 12px;
  font-weight: 400;
  color: var(--c-muted);
}

/* Graduate: the open cases, one meter each (share of those who arrived). */
.status-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.meter-text {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
  font-size: 13px;
  color: var(--c-muted-2);
}
.meter-text .name {
  color: var(--c-text);
}
.fig {
  font-variant-numeric: tabular-nums;
}
.fig b {
  font-size: 15px;
  font-weight: 700;
  color: var(--c-text);
}
.meter {
  height: 8px;
  border-radius: 4px;
  background: var(--meter-track);
  overflow: hidden;
}
.fill {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: var(--c-primary);
}
.meter.unverified {
  background: #fdf0cf;
}
.meter.unverified .fill {
  background: #eda100;
}
.meter.waiting {
  background: #fde3d6;
}
.meter.waiting .fill {
  background: #d95926;
}

#st-quotas h3 .expand {
  position: absolute;
  top: -3px;
  inset-inline-end: 0;
  display: flex;
  padding: 4px;
  border-radius: 6px;
  color: var(--c-muted);
}
#st-quotas h3 .expand:hover {
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.q-modal {
  width: 940px;
  max-width: calc(100vw - 40px);
  height: min(720px, calc(100vh - 40px));
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.q-modal-head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--c-divider);
}
.q-modal-head h2 {
  font-size: 18px;
  font-weight: 700;
  color: var(--c-brand);
}
.q-modal-head small {
  display: inline-flex;
  gap: 8px;
  font-size: 12px;
}
.q-filter-slot {
  display: flex;
  margin-inline-start: 8px;
}
.q-modal-head .close {
  margin-inline-start: auto;
  color: var(--c-muted);
}
.q-modal-body {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 16px 22px 20px;
}
.q-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 10px;
  white-space: nowrap;
}
/* The badges stay beside "Quotas" while they fit there whole; only when they don't do they drop to
   their own line (and wrap inside it if even that's too narrow). The expand button is pinned to the
   heading's far end, out of the flow, so it never moves to the second line. */
#st-quotas h3 {
  position: relative;
  flex-wrap: wrap;
  row-gap: 8px;
  padding-inline-end: 34px;
}
#st-quotas h3 small {
  flex: 0 1 auto;
  min-width: 0;
  flex-wrap: wrap;
  row-gap: 6px;
}
.q-badge.full {
  background: #dcf5ea;
  color: #0a7d0a;
}
.q-badge.near {
  background: #fff3c7;
  color: #8a6100;
}
.q-badge.over {
  background: #ffe1d9;
  color: #c4361b;
}
.q-badge.ok {
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.q-badge.behind {
  background: #ffe6d9;
  color: #a8441a;
}
.tipped {
  cursor: default;
}
.tipped:hover {
  text-decoration: underline dotted;
  text-underline-offset: 3px;
}
</style>
