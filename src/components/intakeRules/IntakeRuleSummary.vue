<script setup lang="ts">
// Body of the "Summary" page, shared by the wizard's last step and the read-only detail page:
// course groups (expandable), "Other confirmed", key dates and guidelines (same order as the first step).
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import SummaryBasket from './SummaryBasket.vue'
import SummaryTargetRow from './SummaryTargetRow.vue'
import GuidelinesEditor from './GuidelinesEditor.vue'
import AnchorDatesEditor from './AnchorDatesEditor.vue'
import { STREAMS, streamOf, findTarget, fmtRange, type IntakeRule, type LiveRow } from '@/data/intakeRules'

// quotas: placed so far per placement program, shown against each quota (today's / past intakeRules).
const props = defineProps<{ d: IntakeRule; editable?: boolean; canFix?: boolean; quotas?: Record<string, number>; live?: Record<string, LiveRow>; regular?: boolean }>()
// fix: go to the wizard step where a missing part is filled in (with the basket to focus).
// `editable` (the wizard's summary step): read-only (24.11), with "Edit" links back to the step
// where each part is set — except the anchor dates and the notes, edited right here (the client's
// answer after 24.11).
const emit = defineEmits<{ editRest: []; editGeneral: []; fix: [stage: 'targets' | 'rest', basketId?: string] }>()

// Opening a basket (or a program) on its own closes the others, and a basket opens with its first
// program showing; closing one leaves the rest as they are. "Expand all" / "Collapse all" open or
// close every basket with all its programs (and separately, every "Other confirmed" course).
// Graduate / prep-stream intake rules have no baskets: their source / predicted programs lead the summary.
const div = computed(() => streamOf(props.d))
const firstTarget = (id: string) => props.d.baskets.find((b) => b.id === id)?.targets[0]?.id
const openBaskets = ref<string[]>(props.d.baskets[0] ? [props.d.baskets[0].id] : [])
const openTargets = ref<string[]>(openBaskets.value.map(firstTarget).filter((x): x is string => !!x))
const openRests = ref<string[]>(props.d.rest[0] ? [props.d.rest[0].id] : [])
// The one basket / source program the reader opened (highlighted in blue). Opening all highlights
// none, so the page doesn't turn all blue.
const focusedBasket = ref<string | null>(openBaskets.value[0] ?? null)
const focusedRest = ref<string | null>(openRests.value[0] ?? null)

function toggleBasket(id: string) {
  if (openBaskets.value.includes(id)) {
    openBaskets.value = openBaskets.value.filter((x) => x !== id)
    if (focusedBasket.value === id) focusedBasket.value = null
    return
  }
  openBaskets.value = [id]
  focusedBasket.value = id
  const first = firstTarget(id)
  openTargets.value = first ? [first] : []
}
function toggleTarget(id: string) {
  openTargets.value = openTargets.value.includes(id) ? openTargets.value.filter((x) => x !== id) : [id]
}
function toggleRest(id: string) {
  const closing = openRests.value.includes(id)
  openRests.value = closing ? openRests.value.filter((x) => x !== id) : [id]
  focusedRest.value = closing ? (focusedRest.value === id ? null : focusedRest.value) : id
}

// A slim line under the stepper (or the navbar on the detail page) that says where the reader is
// once a basket's header has scrolled out of view: "Group N · group › open main course". Clicking it
// scrolls back to that basket's header. It replaces sticking the full headers, which took about a
// third of the screen.
const barTop = ref(56)
const crumb = ref<{ level: string; name: string; target?: string; el: HTMLElement } | null>(null)
let bandObserver: ResizeObserver | undefined
let frame = 0

const zoom = () => Number(getComputedStyle(document.documentElement).zoom) || 1
const targetName = (id: string | undefined) => {
  const t = [...props.d.baskets.flatMap((b) => b.targets), ...props.d.rest].find((x) => x.id === id)
  return t ? (findTarget(t.targetCode)?.name ?? t.targetCode) : undefined
}

function update() {
  frame = 0
  const z = zoom()
  const line = (barTop.value + 36) * z
  // The open main program the line is passing through, inside the given container.
  const openTargetIn = (root: Element) =>
    [...root.querySelectorAll<HTMLElement>('.tr.open')].find((tr) => {
      const r = tr.getBoundingClientRect()
      const row = tr.querySelector('.row')?.getBoundingClientRect()
      return !!row && row.bottom < line && r.bottom > line
    })?.dataset.target

  for (const sb of document.querySelectorAll<HTMLElement>('.summary .sb')) {
    const r = sb.getBoundingClientRect()
    const head = sb.querySelector('.head')?.getBoundingClientRect()
    if (head && head.bottom < line && r.bottom > line) {
      const i = props.d.baskets.findIndex((b) => b.id === sb.dataset.basket)
      crumb.value = { level: `Group ${i + 1}`, name: props.d.baskets[i]?.name ?? '', target: targetName(openTargetIn(sb)), el: sb }
      return
    }
  }
  const rest = document.querySelector<HTMLElement>('.summary .rest-list')
  const restTarget = rest && openTargetIn(rest)
  if (rest && restTarget) {
    crumb.value = { level: 'Other confirmed', name: '', target: targetName(restTarget), el: rest }
    return
  }
  crumb.value = null
}
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(update)
}
function jump() {
  const el = crumb.value?.el
  if (!el) return
  // Land just below the stepper rather than under it.
  el.style.scrollMarginTop = `${barTop.value + 12}px`
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  // The page may not be attached to the document yet when this mounts, so look a tick later.
  setTimeout(() => {
    const band = document.querySelector<HTMLElement>('.stepper-band')
    if (!band) return
    const set = () => (barTop.value = 56 + band.offsetHeight)
    set()
    bandObserver = new ResizeObserver(set)
    bandObserver.observe(band)
  })
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  bandObserver?.disconnect()
  if (frame) cancelAnimationFrame(frame)
})

function expandBaskets(open: boolean) {
  openBaskets.value = open ? props.d.baskets.map((b) => b.id) : []
  focusedBasket.value = null
  openTargets.value = open ? props.d.baskets.flatMap((b) => b.targets.map((t) => t.id)) : []
}
function expandRest(open: boolean) {
  openRests.value = open ? props.d.rest.map((t) => t.id) : []
  focusedRest.value = null
}
// For printing / the PDF: everything open.
defineExpose({
  expandAll() {
    expandBaskets(true)
    expandRest(true)
  },
})

</script>

<template>
  <div class="summary">
    <!-- Zero-height sticky anchor: the line floats from it without taking space in the page. -->
    <div class="crumb-anchor no-print" :style="{ top: `${barTop}px` }">
      <Transition name="crumb">
        <button v-if="crumb" type="button" class="crumb" title="Back to the top of the group" @click="jump">
          <span class="crumb-level">{{ crumb.level }}</span>
          <b v-if="crumb.name">{{ crumb.name }}</b>
          <template v-if="crumb.target">
            <AppIcon v-if="crumb.name" name="chevron-right" :size="16" class="crumb-sep" />
            <span class="crumb-target">{{ crumb.target }}</span>
          </template>
          <AppIcon name="chevron-up" :size="16" class="crumb-up" />
        </button>
      </Transition>
    </div>
    <!-- The page's section title (slot "head") and the open / close all buttons, on one line -->
    <div v-if="$slots.head || d.baskets.length" class="summary-head" :class="{ 'with-head': !!$slots.head }">
      <slot name="head" />
      <div v-if="d.baskets.length" class="bulk no-print">
        <button type="button" class="dv-link bulk-btn" @click="expandBaskets(true)">
          <AppIcon name="unfold-more" :size="16" />
          Expand all groups
        </button>
        <button type="button" class="dv-link bulk-btn" @click="expandBaskets(false)">
          <AppIcon name="unfold-less" :size="16" />
          Collapse all groups
        </button>
      </div>
    </div>
    <SummaryBasket
      v-for="(b, i) in d.baskets"
      :key="b.id"
      :basket="b"
      :index="i"
      :open="openBaskets.includes(b.id)"
      :focused="focusedBasket === b.id"
      :open-targets="openTargets"
      :quotas="quotas"
      :live="live"
      :regular="regular"
      :can-fix="canFix"
      @toggle="toggleBasket(b.id)"
      @toggle-target="toggleTarget"
      @fix="emit('fix', 'targets', b.id)"
    />
    <p v-if="div === 'ba' && !d.baskets.length" class="dv-card empty">No course groups have been set up in this intake rule</p>

    <div class="dv-card extras">
      <!-- Other confirmed -->
      <section>
        <div class="sec-head">
          <h3>{{ div === 'ba' ? 'Other confirmed' : STREAMS[div].sourcesTitle }}</h3>
          <span class="sec-acts no-print">
            <template v-if="d.rest.length">
              <button type="button" class="dv-link bulk-btn" @click="expandRest(true)">
                <AppIcon name="unfold-more" :size="16" />
                Expand all courses
              </button>
              <button type="button" class="dv-link bulk-btn" @click="expandRest(false)">
                <AppIcon name="unfold-less" :size="16" />
                Collapse all courses
              </button>
            </template>
            <button v-if="editable" type="button" class="dv-link" @click="emit('editRest')">Edit</button>
          </span>
        </div>
        <div v-if="d.rest.length" class="rest-list">
          <SummaryTargetRow
            v-for="t in d.rest"
            :key="t.id"
            :target="t"
            :open="openRests.includes(t.id)"
            :focused="focusedRest === t.id"
            :quotas="quotas"
            :live="live"
            :regular="regular"
            :stream="div"
            :fix-label="canFix ? (div === 'ba' ? 'Go to the Other confirmed step' : 'Go to the Placement courses step') : undefined"
            @toggle="toggleRest(t.id)"
            @fix="emit('fix', div === 'ba' ? 'rest' : 'targets')"
          />
        </div>
        <p v-else class="none">{{ div === 'ba' ? 'No other confirmed enrolments set up' : 'No courses set up' }}</p>
      </section>

      <!-- Key dates -->
      <section>
        <div class="dv-section-head">
          <h3>Key dates</h3>
          <small>Fixed date ranges per faculty</small>
        </div>
        <!-- In the wizard's summary they're edited right here (24.11 answer: yes). -->
        <AnchorDatesEditor v-if="editable" :anchors="d.anchors" compact />
        <ul v-else-if="d.anchors.length" class="anchors">
          <li v-for="a in d.anchors" :key="a.id">
            <span class="dv-label">Title</span>
            <b>{{ a.title }}</b>
            <span class="dv-label">Date range</span>
            <b>{{ fmtRange(a) }}</b>
          </li>
        </ul>
        <p v-else class="none">No key dates set up</p>
      </section>

      <!-- Notes & guidelines (from the first step) -->
      <section>
        <div class="dv-section-head">
          <h3>Notes & guidelines</h3>
          <small>Key points, guidelines and general notes for the intake rule</small>
        </div>
        <GuidelinesEditor :items="d.guidelines" :editable="editable" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.edit-link {
  margin-inline-start: auto;
}
.summary {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.empty {
  color: var(--c-muted);
}
.crumb-anchor {
  position: sticky;
  z-index: 14;
  height: 0;
  /* Cancels the list's gap, so the anchor adds no space. */
  margin-bottom: -20px;
}
/* Frosted like the stepper above it, with the basket's blue for its name. */
.crumb {
  position: absolute;
  inset-inline: 0;
  top: 0;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 16px;
  border-radius: 0 0 10px 10px;
  background: rgba(226, 234, 253, 0.9);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  box-shadow: 0 6px 16px rgba(7, 25, 56, 0.08);
  font-size: 14px;
  color: var(--c-brand);
  text-align: start;
  white-space: nowrap;
}
.crumb-level {
  flex-shrink: 0;
  padding: 1px 8px;
  border-radius: 10px;
  background: #fff;
  font-size: 12px;
  font-weight: 700;
  color: var(--c-primary);
}
.crumb b {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.crumb-sep {
  flex-shrink: 0;
  opacity: 0.6;
}
.crumb-target {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--c-text);
}
.crumb-up {
  flex-shrink: 0;
  margin-inline-start: auto;
  opacity: 0.7;
}
.crumb:hover .crumb-up {
  opacity: 1;
}
.crumb-enter-active,
.crumb-leave-active {
  transition: opacity 0.15s, transform 0.15s;
}
.crumb-enter-from,
.crumb-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
/* Open / close every basket at once, at the far (right) end above the list. */
.summary-head {
  display: flex;
  align-items: baseline;
  justify-content: flex-end;
  gap: 16px;
  margin-bottom: -8px;
}
.summary-head.with-head {
  justify-content: flex-start;
  margin: 36px 0 0;
}
.bulk {
  display: flex;
  gap: 16px;
}
.with-head .bulk {
  margin-inline-start: auto;
}
.sec-acts {
  display: flex;
  align-items: center;
  gap: 16px;
}
.bulk-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
}
.bulk-btn:hover {
  text-decoration: underline;
}
.extras {
  display: flex;
  flex-direction: column;
}
.extras > section {
  padding: 10px 0 40px;
}
.extras > section + section {
  border-top: 1px solid #e2e8f8;
  padding-top: 40px;
}
.sec-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.sec-head h3 {
  font-size: 16px;
  font-weight: 700;
}
/* Same list as the programs inside a basket. */
/* Each program its own card (see SummaryTargetRow). */
.rest-list {
  display: flex;
  flex-direction: column;
}
.none {
  font-size: 14px;
  color: var(--c-muted);
}
.anchors {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.anchors li {
  display: grid;
  grid-template-columns: auto 160px auto 1fr;
  align-items: center;
  gap: 10px;
  font-size: 16px;
}
</style>
