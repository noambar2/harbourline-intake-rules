<script setup lang="ts">
// Read-only view of an existing intakeRule. Not in Figma — built from the "Summary page" layout,
// plus a header with actions and a "General settings" card (which the summary page doesn't show).
import '@/components/intakeRules/intakeRules.css'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from '@/components/intakeRules/DvIcon.vue'
import IntakeRuleSummary from '@/components/intakeRules/IntakeRuleSummary.vue'
import TabOrderGrid from '@/components/intakeRules/TabOrderGrid.vue'
import IntakeRuleStatusBadge from '@/components/intakeRules/IntakeRuleStatusBadge.vue'
import MetaLine from '@/components/intakeRules/MetaLine.vue'
import ConfirmDelete from '@/components/intakeRules/ConfirmDelete.vue'
import IntakeRuleStats from '@/components/intakeRules/IntakeRuleStats.vue'
import { viewer } from '@/stores/viewer'
import { stream } from '@/stores/stream'
import {
  STREAMS,
  deleteIntakeRule,
  streamOf,
  intakeRuleStatus,
  intakeRuleTotals,
  exampleIntakeRule,
  fmtDate,
  getIntakeRule,
  hasLiveStats,
  isPast,
  liveStats,
  saveIntakeRule,
  ownerCards,
} from '@/data/intakeRules'

// `id`: shown inside the intakeRules tab (a regular officer's example intake rule) instead of by route.
const props = defineProps<{ id?: string }>()
const route = useRoute()
const router = useRouter()

// A regular officer (spec: from the desks module) reads the published intake rule only: desk
// and desk lead, the courses and their fields, notes, anchor dates and the signature —
// always the selected stream's example intakeRule, whatever the address.
const regular = computed(() => viewer.value === 'regular')
const d = computed(() =>
  regular.value && !props.id ? exampleIntakeRule(stream.value) : getIntakeRule(props.id ?? String(route.params.id)),
)
const totals = computed(() => (d.value ? intakeRuleTotals(d.value) : null))
// Graduate stream: the plans of all the source courses.
const restPlans = computed(() => d.value?.rest.reduce((s, t) => s + (Number(t.plans) || 0), 0) ?? 0)
// Placed and transferred so far across the baskets (or the targets, in a stream without baskets).
const dayTotals = computed(() => {
  if (!d.value || !stats.value || regular.value) return null
  const ids = d.value.baskets.length ? d.value.baskets.map((b) => b.id) : d.value.rest.map((t) => t.id)
  return ids.reduce(
    (a, id) => ({ placed: a.placed + (stats.value!.byId[id]?.placed ?? 0), transferred: a.transferred + (stats.value!.byId[id]?.transferred ?? 0) }),
    { placed: 0, transferred: 0 },
  )
})
const tabsOpen = ref(false)
const owner = computed(() => (d.value ? ownerCards[d.value.owner] : undefined))
// Live intake-day numbers: today's intakeRule (in progress) and past ones (final).
const stats = computed(() => (d.value && hasLiveStats(d.value) ? liveStats(d.value) : null))

function edit() {
  if (d.value) router.push({ path: '/new', query: { edit: d.value.id } })
}
function fix(step: 'targets' | 'rest', basket?: string) {
  if (d.value) router.push({ path: '/new', query: { edit: d.value.id, step, ...(basket ? { basket } : {}) } })
}
// Saved-but-unpublished changes go out to the desk from here, too.
function publish() {
  if (!d.value) return
  saveIntakeRule({ ...d.value, unpublishedChanges: false, draft: false })
}

// Delete (today's or a future intakeRule), the change log, and the summary as a PDF.
const deleting = ref(false)
function remove() {
  if (d.value) deleteIntakeRule(d.value.id)
  router.push('/')
}
const summary = ref<InstanceType<typeof IntakeRuleSummary>>()
// The PDF is the browser's "save as PDF": every basket and target opens first, then it prints.
async function pdf() {
  summary.value?.expandAll()
  tabsOpen.value = true
  await nextTick()
  window.print()
}
onMounted(() => {
  if (route.query.print) setTimeout(pdf, 300)
})

// A slim sticky bar under the nav (back, name, status, actions) once the title row scrolls away.
const titleRow = ref<HTMLElement | null>(null)
const stuck = ref(false)
let io: IntersectionObserver | null = null
watch(titleRow, (el) => {
  io?.disconnect()
  if (!el) return
  // The nav bar is 56px, under the page's 0.85 zoom.
  io = new IntersectionObserver(([e]) => (stuck.value = !e!.isIntersecting && e!.boundingClientRect.top < 100), {
    rootMargin: '-48px 0px 0px 0px',
  })
  io.observe(el)
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <main v-if="d && regular" class="dv-page regular-page">
    <div class="dv-title-row head">
      <h1 class="dv-title">Example intake rule · {{ STREAMS[streamOf(d)].label }}</h1>
      <!-- No actions for a regular officer, so the desk and owner take the far end of the row. -->
      <div class="dv-meta">
        <span>{{ d.desk || 'No desk' }}</span>
        <span>Lead {{ d.owner || '-' }}</span>
      </div>
    </div>
    <IntakeRuleSummary :key="d.id" :d="d" regular>
      <template #head>
      <div class="section-title">
        <h2>{{ streamOf(d) === 'ba' ? 'Course groups and courses' : 'Courses' }}</h2>
        <span v-if="streamOf(d) === 'ba'" class="kpis">{{ totals?.baskets }} groups · {{ totals?.targets }} main courses</span>
        <span v-else class="kpis">{{ d.rest.length }} main courses</span>
      </div>
      </template>
    </IntakeRuleSummary>
    <footer class="signature">
      <b>{{ owner?.title }} {{ d.owner }}</b>
      <span class="sig-meta">{{ owner?.role }}<template v-if="owner"> · Employee no. {{ owner.pn }}</template></span>
      <span class="sig-line" />
      <span class="sig-when">Last edited {{ fmtDate(d.updatedAt) }} · {{ d.updatedTime }} by {{ d.updatedBy }}</span>
    </footer>
  </main>

  <main v-else-if="d" class="dv-page">
    <!-- The back link and, at the far end of the same line, the desk, owner and date — so the
         title row holds only the name, the status and the actions. -->
    <div class="top-row">
      <RouterLink to="/" class="back no-print">
        <AppIcon name="chevron-left" :size="18" />
        Back to intake rules
      </RouterLink>
      <MetaLine :d="d" />
    </div>

    <!-- Sticky bar: appears once the title row has scrolled out of view. -->
    <div class="stick-bar no-print" :class="{ on: stuck }" :aria-hidden="!stuck">
      <div class="stick-in">
        <RouterLink to="/" class="stick-back" aria-label="Back to intake rules" data-hover-tip="Back to intake rules">
          <AppIcon name="chevron-left" :size="20" />
        </RouterLink>
        <b class="stick-name">{{ d.name || 'Intake rule' }}</b>
        <span class="hid sm">#{{ d.id }}</span>
        <IntakeRuleStatusBadge :status="intakeRuleStatus(d)" />
        <div class="actions">
          <button type="button" class="act-link icon" aria-label="Download PDF" data-hover-tip="Download PDF" @click="pdf">
            <DvIcon name="download" :size="18" />
          </button>
          <button v-if="!isPast(d)" type="button" class="act-link icon" aria-label="Edit" data-hover-tip="Edit intake rule" @click="edit">
            <DvIcon name="edit" :size="18" />
          </button>
          <button
            v-if="!isPast(d)"
            type="button"
            class="act-link icon danger"
            aria-label="Delete"
            data-hover-tip="Delete intake rule"
            @click="deleting = true"
          >
            <DvIcon name="trash" :size="18" />
          </button>
        </div>
      </div>
    </div>

    <div ref="titleRow" class="dv-title-row head">
      <h1 class="dv-title">{{ d.name || 'Intake rule' }} <span class="hid">#{{ d.id }}</span></h1>
      <IntakeRuleStatusBadge :status="intakeRuleStatus(d)" />
      <!-- Left to right: download, edit, and delete at the far end, apart from the main action. (The change log is set aside for now;
           it's still in the previous version.) -->
      <div class="actions no-print">
        <button type="button" class="act-link icon" aria-label="Download PDF" data-hover-tip="Download PDF" @click="pdf">
          <DvIcon name="download" :size="18" />
        </button>
        <button v-if="!isPast(d)" type="button" class="act-link icon" aria-label="Edit" data-hover-tip="Edit intake rule" @click="edit">
          <DvIcon name="edit" :size="18" />
        </button>
        <button
          v-if="!isPast(d)"
          type="button"
          class="act-link icon danger"
          aria-label="Delete"
          data-hover-tip="Delete intake rule"
          @click="deleting = true"
        >
          <DvIcon name="trash" :size="18" />
        </button>
      </div>
    </div>

    <p v-if="d.draft" class="notice">
      <AppIcon name="info" :size="16" />
      This intake rule is saved as a draft and hasn't been published to the desk yet. Click “Edit” to finish it.
    </p>
    <p v-else-if="d.unpublishedChanges" class="notice pending">
      <AppIcon name="info" :size="16" />
      Some saved changes haven't been published to the desk yet. The desk's officers see the published version.
      <button type="button" class="btn btn-soft sm resume" @click="edit">
        <DvIcon name="edit" :size="14" />
        Back to editing
      </button>
      <button type="button" class="btn btn-primary sm publish" @click="publish">Publish changes</button>
    </p>
    <p v-else-if="isPast(d)" class="notice past">
      <AppIcon name="info" :size="16" />
      This intake rule has ended - view only, it can't be edited.
    </p>

    <!-- General settings -->
    <section class="dv-card general">
      <!-- The name is in the page title, so it isn't repeated here. -->
      <dl class="grid4">
        <div>
          <dt>Faculty</dt>
          <dd>{{ d.district || '-' }}</dd>
        </div>
        <div>
          <dt>Desk</dt>
          <dd>{{ d.desk || '-' }}</dd>
        </div>
        <div>
          <dt>Desk lead</dt>
          <dd>{{ d.owner || '-' }}</dd>
        </div>
        <div>
          <dt>Date</dt>
          <dd>{{ d.date ? fmtDate(d.date) : '-' }}</dd>
        </div>
      </dl>
      <dl class="grid3" :class="{ two: streamOf(d) !== 'grad' }">
        <div>
          <dt>Reasons</dt>
          <dd class="dv-chips">
            <span v-for="v in d.reasons" :key="v" class="dv-chip">{{ v }}</span>
          </dd>
        </div>
        <div>
          <dt>Forecasts</dt>
          <dd class="dv-chips">
            <span v-for="v in d.forecasts" :key="v" class="dv-chip">{{ v }}</span>
          </dd>
        </div>
        <div v-if="streamOf(d) === 'grad'">
          <dt>Intakes</dt>
          <dd class="dv-chips">
            <span v-for="v in d.cohorts" :key="v" class="dv-chip">{{ v }}</span>
          </dd>
        </div>
      </dl>
      <!-- Same collapsible section as on the edit screen, without dragging. -->
      <div class="tabs-section">
        <button type="button" class="dv-section-head toggle" :aria-expanded="tabsOpen" @click="tabsOpen = !tabsOpen">
          <h3>Desk tab order</h3>
          <AppIcon :name="tabsOpen ? 'chevron-up' : 'chevron-down'" :size="20" class="chev" />
          <small v-if="tabsOpen">The order the tabs appear in at the desk</small>
        </button>
        <TabOrderGrid v-if="tabsOpen" :tabs="d.tabOrder" readonly />
      </div>
    </section>

    <IntakeRuleStats v-if="stats" :d="d" :stats="stats" />
    <p v-else-if="!d.draft" class="stats-later">
      <AppIcon name="info" :size="16" />
      The day's figures (arrivals, placements and quotas) will show here on the intake day.
    </p>

    <IntakeRuleSummary ref="summary" :key="d.id" :d="d" :can-fix="!isPast(d)" :quotas="stats?.quotas" :live="stats?.byId" @fix="fix">
      <template #head>
      <div class="section-title">
        <h2>{{ streamOf(d) === 'ba' ? 'Course groups and courses' : 'Courses' }}</h2>
        <span v-if="streamOf(d) === 'ba'" class="kpis">{{ totals?.baskets }} groups · {{ totals?.targets }} main courses</span>
        <span v-else class="kpis">{{ d.rest.length }} main courses · {{ STREAMS[streamOf(d)].label }}</span>
        <!-- The day at a glance, over the baskets (or the targets without baskets) -->
        <!-- Places as a chip beside Placed / Transferred (undergraduate and postgraduate). The Pathways stream has none: its "Placed" is a
             tile in the control panel above. -->
        <span v-if="streamOf(d) !== 'prep'" class="day-sum">
          <span v-if="streamOf(d) === 'ba'" class="day-chip">Places <b>{{ totals?.plans }}</b></span>
          <span v-if="streamOf(d) === 'grad'" class="day-chip">Places <b>{{ restPlans }}</b></span>
          <span v-if="dayTotals" class="day-chip">Placed <b>{{ dayTotals.placed }}</b></span>
          <span v-if="dayTotals && streamOf(d) !== 'prep'" class="day-chip">{{ streamOf(d) === 'grad' ? 'Transferred (placed on a course)' : 'Transferred' }} <b>{{ dayTotals.transferred }}</b></span>
        </span>
      </div>
      </template>
    </IntakeRuleSummary>

    <!-- Signature (spec 13.4), at the end of the page: who is responsible (title, name, position)
         and when the intakeRule was last updated. -->
    <footer class="signature">
      <b>{{ owner?.title }} {{ d.owner }}</b>
      <span class="sig-meta">{{ owner?.role }}<template v-if="owner"> · Employee no. {{ owner.pn }}</template></span>
      <span class="sig-line" />
      <span class="sig-when">Last edited {{ fmtDate(d.updatedAt) }} · {{ d.updatedTime }} by {{ d.updatedBy }}</span>
    </footer>

    <ConfirmDelete v-if="deleting" :d="d" @confirm="remove" @close="deleting = false" />
  </main>

  <main v-else class="dv-page missing">
    <h1 class="dv-title">Intake rule not found</h1>
    <p>The link may be wrong, or the intake rule may have been deleted.</p>
    <RouterLink to="/" class="btn btn-soft">Back to intake rules</RouterLink>
  </main>
</template>

<style scoped>
/* Regular officer: no details card between the title and the targets, so they sit closer. */
.regular-page :deep(.summary-head) {
  margin-top: 12px;
}
.stats-later {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 28px;
  padding: 12px 16px;
  border-radius: 10px;
  background: #fff;
  font-size: 14px;
  color: var(--c-muted-2);
}
.notice.pending {
  background: #fff3c7;
  color: #7a5600;
}
.notice .resume {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-inline-start: auto;
  height: 30px;
  padding: 0 14px;
  background: #fff;
}
.notice .publish {
  height: 30px;
  padding: 0 14px;
}
/* The desk lead's signature, at the bottom right like a signed document: title and
   full name, position and employee number, a signature line under them, and the last update. */
.signature {
  margin-top: 36px;
  margin-inline-start: auto;
  width: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  text-align: center;
}
.sig-line {
  width: 100%;
  height: 1px;
  margin-top: 10px;
  background: var(--c-text);
  opacity: 0.35;
}
.signature b {
  font-size: 17px;
  font-weight: 700;
  color: var(--c-brand);
}
.sig-meta {
  font-size: 13px;
  color: var(--c-muted-2);
}
.sig-when {
  margin-top: 4px;
  font-size: 12px;
  color: var(--c-muted);
  font-variant-numeric: tabular-nums;
}
.stick-bar {
  position: fixed;
  top: 56px;
  inset-inline: 0;
  z-index: 15;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(6px);
  border-top: 1px solid #e3e9f4;
  border-bottom: 1px solid var(--c-divider);
  box-shadow: 0 4px 14px rgba(7, 25, 56, 0.06);
  transform: translateY(-110%);
  opacity: 0;
  pointer-events: none;
  transition: transform 0.2s, opacity 0.2s;
}
.stick-bar.on {
  transform: none;
  opacity: 1;
  pointer-events: auto;
}
.stick-in {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 1300px;
  height: 52px;
  margin: 0 auto;
  padding: 0 60px;
}
.stick-back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: var(--c-primary);
}
.stick-back:hover {
  background: var(--c-primary-soft);
}
.stick-name {
  overflow: hidden;
  font-size: 16px;
  font-weight: 600;
  color: var(--c-primary-dark);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.top-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 14px;
}
.top-row :deep(.dv-meta) {
  margin-inline-start: auto;
  font-size: 13px;
}
.back {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 13px;
  color: var(--c-primary);
  text-decoration: none;
}
.head {
  margin-bottom: 22px;
}
.actions {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
}
/* Link-style actions: icon and text in the action's colour, a soft tint on hover. */
.act-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--c-primary);
  transition: background 0.15s;
}
.act-link:hover {
  background: var(--c-primary-soft);
}
.act-link.icon {
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 50%;
  background: var(--c-primary-soft);
}
.act-link.icon:hover {
  background: #d9e4ff;
}
.act-link.icon.danger {
  background: #ffeef0;
}
.act-link.icon.danger:hover {
  background: #ffdde2;
}
.act-link.danger {
  color: var(--c-danger);
}
.act-link.danger:hover {
  background: #ffe8eb;
}
.notice {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: 8px;
  background: #fff3c7;
  color: #8a6100;
  font-size: 14px;
}
.notice.past {
  background: var(--c-header-bg);
  color: var(--c-brand);
}
.general {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 24px;
}
.kpis {
  font-size: 13px;
  color: var(--c-muted);
}
.day-sum {
  margin-inline-start: auto;
  display: inline-flex;
  gap: 8px;
}
.day-chip {
  padding: 4px 12px;
  border-radius: 14px;
  background: #fff;
  border: 1px solid var(--c-border-2);
  font-size: 13px;
  color: var(--c-muted-2);
}
.day-chip b {
  margin-inline-start: 4px;
  font-size: 15px;
  font-weight: 700;
  color: var(--c-text);
}
dl {
  display: grid;
  gap: 20px;
  align-self: stretch;
}
.grid4 {
  grid-template-columns: repeat(4, 1fr);
}
.hid {
  font-size: 18px;
  font-weight: 400;
  color: var(--c-muted);
}
.hid.sm {
  font-size: 14px;
}
.grid3 {
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
}
.grid3.two {
  grid-template-columns: repeat(2, 1fr);
}
/* Soft dividers between reasons / forecasts / placement season. */
.grid3 > div {
  padding-inline: 20px;
  border-inline-start: 1px solid var(--c-divider);
}
.grid3 > div:first-child {
  padding-inline-start: 0;
  border-inline-start: 0;
}
dt {
  margin-bottom: 6px;
  font-size: 14px;
  color: #6d6e8d;
}
dd {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
}
.tabs-section {
  align-self: stretch;
  margin-top: 6px;
}
/* The section title doubles as the open/close control (as on the first wizard step). */
.toggle {
  width: 100%;
  padding: 0;
  text-align: start;
  cursor: pointer;
}
.toggle[aria-expanded='false'] {
  margin-bottom: 0;
}
.toggle .chev {
  align-self: center;
  margin-inline-start: -4px;
  color: var(--c-text);
}
.toggle:hover h3 {
  color: var(--c-primary);
}
.section-title {
  flex: 1;
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.section-title h2 {
  font-size: 20px;
  font-weight: 500;
  color: var(--c-primary-dark);
}
.missing {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
}
.missing p {
  color: var(--c-muted);
}
.missing .btn {
  text-decoration: none;
}
</style>
