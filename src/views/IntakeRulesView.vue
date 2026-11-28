<script setup lang="ts">
// Intake rules main page (spec 13.5). A desk lead sees only their own desk and stream,
// in one list with a filter: Upcoming (today's and future, nearest first, today's marked), Drafts, and
// Ended (view only). When no intake rule is set for today, an empty card takes today's place.
// Figma ("Main page") only gives the frame; the cards, search and filters are in its visual language.
import '@/components/intakeRules/intakeRules.css'
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from '@/components/intakeRules/DvIcon.vue'
import IntakeRuleCards from '@/components/intakeRules/IntakeRuleCards.vue'
import { STREAMS, TODAY, intakeRulesState, hiddenByPreview, intakeRuleStatus, streamOf, exampleIntakeRule, isPast, type IntakeRule } from '@/data/intakeRules'
import { stream } from '@/stores/stream'
import { viewer } from '@/stores/viewer'
import IntakeRuleDetailView from './IntakeRuleDetailView.vue'

const query = ref('')
// One list with a filter: Upcoming (today's, scheduled and drafts — the default), Drafts, Ended.
type Filter = 'near' | 'draft' | 'ended'
const status = ref<Filter>('near')

// Cards or table rows; remembered per browser (a convenience, so it may come back empty).
const VIEW_KEY = 'intakeRules-view'
function savedView(): 'cards' | 'table' {
  try {
    return localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'cards'
  } catch {
    return 'cards'
  }
}
const view = ref<'cards' | 'table'>(savedView())
function setView(v: 'cards' | 'table') {
  view.value = v
  try {
    localStorage.setItem(VIEW_KEY, v)
  } catch {
    /* storage unavailable: the choice just isn't remembered */
  }
}

// A date matches however it's typed: 04.05.2025, 4/5/25, 4.5, 05.2025, 2025-05-04…
function dateMatches(iso: string, q: string) {
  if (!iso || !/^[\d./\-\s]+$/.test(q) || !/\d/.test(q)) return false
  const [y, m, d] = iso.split('-')
  const parts = q.split(/[./\-\s]+/).filter(Boolean)
  if (parts.length === 1) {
    const p = parts[0]!
    return [d, m, y].includes(p) || iso.replace(/-/g, '').includes(p) || `${d}${m}${y}`.includes(p)
  }
  if (/^\d{4}$/.test(parts[0]!)) {
    // Year first (2025-05-04).
    const [py, pm, pd] = parts
    return py === y && (!pm || Number(pm) === Number(m)) && (!pd || Number(pd) === Number(d))
  }
  const [pd, pm, py] = parts
  const yearOk = !py || py === y || (py.length === 2 && y!.endsWith(py))
  // "05.2025" is a month and a year.
  if (parts.length === 2 && /^\d{4}$/.test(pm!)) return Number(pd) === Number(m) && pm === y
  return Number(pd) === Number(d) && Number(pm) === Number(m) && yearOk
}
function matches(d: IntakeRule) {
  const q = query.value.trim().toLowerCase()
  if (!q) return true
  return (
    dateMatches(d.date, q) ||
    [d.name, d.id, d.owner, ...d.cohorts, ...d.baskets.map((b) => b.name)].some((s) => s.toLowerCase().includes(q))
  )
}

// Mockup only: "Preview: no intake rule today" (in the mockup settings) hides today's intakeRule here too.

// The selected stream's own desk (navbar switch in the mockup).
const info = computed(() => STREAMS[stream.value])
const mine = computed(() =>
  intakeRulesState.list.filter(
    (d) => streamOf(d) === stream.value && d.desk === info.value.desk && !hiddenByPreview(d),
  ),
)
const hasToday = computed(() => mine.value.some((d) => d.date === TODAY))
// A regular officer has no intake rules list: they open the published intakeRule straight away
// (today's, or else the nearest one) — the "Example intake rule" of the selected stream.
const example = computed(() => exampleIntakeRule(stream.value))
const searching = computed(() => !!query.value.trim())
// "Ended" lists the last two weeks only (older ones are still found by the search).
const TWO_WEEKS_AGO = (() => {
  const t = new Date(`${TODAY}T00:00:00`)
  t.setDate(t.getDate() - 14)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
})()
const recent = (d: IntakeRule) => d.date >= TWO_WEEKS_AGO
// Upcoming first (nearest date first), then ended ones (latest first). A search sets the filter
// aside and looks across all of them, ended ones included, so an old intakeRule isn't missed.
const rows = computed(() => {
  const f = status.value
  const list = mine.value.filter(matches).filter((d) => {
    if (searching.value) return true
    const ended = isPast(d)
    if (f === 'ended') return ended && recent(d)
    if (f === 'near') return !ended
    return !ended && d.draft
  })
  const up = list.filter((d) => !isPast(d)).sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  const done = list.filter((d) => isPast(d)).sort((a, b) => b.date.localeCompare(a.date))
  return [...up, ...done]
})
const counts = computed(() => {
  const up = mine.value.filter((d) => !isPast(d))
  return {
    near: up.length,
    draft: up.filter((d) => d.draft).length,
    ended: mine.value.filter((d) => isPast(d) && recent(d)).length,
  }
})
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'near', label: 'Upcoming' },
  { key: 'draft', label: 'Drafts' },
  { key: 'ended', label: 'Ended' },
]
const emptyText = computed(() => {
  if (searching.value) return 'No intake rules match your search'
  if (status.value === 'ended') return 'No intake rules have ended in the last two weeks'
  if (status.value === 'draft') return 'No drafts'
  return 'No upcoming intake rules. Click “New intake rule” to create one.'
})
</script>

<template>
  <IntakeRuleDetailView v-if="viewer === 'regular' && example" :id="example.id" :key="example.id" />
  <main v-else class="dv-page">
    <!-- First line: the desk and stream, and (far end) the mockup-only toggle, centred on
         one line. Then the title with search and the cards / table switch, and "New intake rule". -->
    <div class="eyebrow-row">
      <span class="scope">{{ info.desk }} · {{ info.label }}</span>
    </div>
    <div class="dv-title-row">
      <h1 class="dv-title">Intake rules</h1>
      <label class="search">
        <AppIcon name="search" :size="18" />
        <input v-model="query" placeholder="Search by name, date, lead or group" aria-label="Search intake rules" />
      </label>
      <div class="view-toggle" role="group" aria-label="View">
        <button :class="{ on: view === 'cards' }" title="Card view" aria-label="Card view" :aria-pressed="view === 'cards'" @click="setView('cards')">
          <DvIcon name="grid" :size="18" />
        </button>
        <button :class="{ on: view === 'table' }" title="Table view" aria-label="Table view" :aria-pressed="view === 'table'" @click="setView('table')">
          <DvIcon name="list" :size="18" />
        </button>
      </div>
      <RouterLink to="/new" class="btn btn-primary new-btn">
        <AppIcon name="plus" :size="16" />
        New intake rule
      </RouterLink>
    </div>


    <!-- While searching: the results across all intakeRules, instead of the filter. -->
    <div v-if="searching" class="group-row">
      <h2 class="results-title">Search results ({{ rows.length }})</h2>
      <span class="count">The search includes intake rules that have ended</span>
    </div>
    <div v-else class="group-row">
      <div class="seg" role="tablist" aria-label="Filter intake rules">
        <button v-for="f in FILTERS" :key="f.key" role="tab" :aria-selected="status === f.key" :class="{ on: status === f.key }" @click="status = f.key">
          {{ f.label }} ({{ counts[f.key] }})
        </button>
      </div>
      <span v-if="status === 'ended'" class="count">View only · showing intake rules from the last two weeks</span>
    </div>
    <section class="dv-card list-card">
      <!-- No intakeRule today: an empty card in today's place, at the head of Upcoming. -->
      <IntakeRuleCards :rows="rows" :view="view" editable :empty="emptyText" :no-today="!hasToday && status === 'near' && !searching" />
    </section>
  </main>
</template>

<style scoped>
.dv-page {
  padding-top: 14px;
}
.scope {
  font-size: 13px;
  color: var(--c-muted);
}
.eyebrow-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}
.dv-title {
  margin-inline-end: 12px;
}
.new-btn {
  margin-inline-start: auto;
  text-decoration: none;
}
.group-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 20px 0 12px;
}
.results-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--c-primary-dark);
}
.list-card {
  padding: 20px;
}
.dv-title-row .search {
  width: 300px;
  /* The same grey as the cards / table switch beside it. */
  background: #e9eef7;
}
.dv-title-row .search:focus-within {
  box-shadow: inset 0 0 0 1px var(--c-primary);
}
.view-toggle {
  display: flex;
  padding: 2px;
  border-radius: 16px;
  background: #e9eef7;
}
.view-toggle button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 28px;
  padding: 0;
  border-radius: 14px;
  color: var(--c-muted-2);
}
.view-toggle button.on {
  background: #fff;
  color: var(--c-primary);
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.12);
}
.seg {
  display: flex;
  padding: 2px;
  border-radius: 16px;
  background: #e9eef7;
}
/* Same segmented look as the cards / table toggle: the chosen one is a raised white pill. */
.seg button {
  height: 28px;
  padding: 0 14px;
  border-radius: 14px;
  font-size: 13px;
  color: var(--c-muted-2);
}
.seg button.on {
  background: #fff;
  color: var(--c-primary);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.12);
}
.count {
  font-size: 14px;
  color: var(--c-muted);
}
</style>
