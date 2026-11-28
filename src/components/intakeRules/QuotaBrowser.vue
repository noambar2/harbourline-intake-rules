<script setup lang="ts">
// Quotas, level by level: the course groups (with Other confirmed) → a group's main courses → a main
// course's placement courses, each with its quota fill. Emptiest first. Breadcrumbs lead back up.
// Without course groups (postgraduate / pathways streams) the list starts at the main courses. `expanded` (the popup) adds
// a search across all placement courses, a state filter and a sort.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import {
  STREAMS,
  streamOf,
  findTarget,
  quotaState,
  type IntakeRule,
  type LiveStats,
  type MainTarget,
} from '@/data/intakeRules'

type QState = 'ok' | 'near' | 'full' | 'behind' | 'over'
export interface QuotaPath {
  group?: string
  main?: string
}
interface Node {
  id: string
  name: string
  code?: string
  placed: number
  quota: number
  state: QState
  /** Placement targets under it, by state (aggregates only). */
  counts: Record<QState, number>
  children: Node[]
  /** Where it sits, for search results. */
  trail?: string
  /** Its basket and main program (placement programs, for the table view). */
  basket?: string
  mainName?: string
}

const props = defineProps<{
  d: IntakeRule
  stats: LiveStats
  expanded?: boolean
}>()
const path = defineModel<QuotaPath>('path', { default: () => ({}) })

const zero = (): Record<QState, number> => ({
  ok: 0,
  near: 0,
  full: 0,
  behind: 0,
  over: 0,
})
const nameOf = (code: string) => findTarget(code)?.name ?? code

function aggregate(id: string, name: string, children: Node[], code?: string): Node {
  const quota = children.reduce((s, c) => s + c.quota, 0)
  const placed = children.reduce((s, c) => s + Math.min(c.placed, c.quota), 0)
  const counts = zero()
  for (const c of children) {
    if (c.children.length) for (const k of Object.keys(counts) as QState[]) counts[k] += c.counts[k]
    else counts[c.state]++
  }
  return {
    id,
    name,
    code,
    placed,
    quota,
    state: quotaState(placed, quota, props.stats.dayProgress),
    counts,
    children,
  }
}
function mainNode(t: MainTarget, groupName?: string): Node {
  const subs: Node[] = t.subTargets.map((s) => {
    const quota = Number(s.quantity) || 0
    const placed = props.stats.quotas[s.id] ?? 0
    return {
      id: s.id,
      name: nameOf(s.targetCode),
      code: s.targetCode,
      placed,
      quota,
      state: quotaState(placed, quota, props.stats.dayProgress),
      counts: zero(),
      children: [],
      trail: [groupName, nameOf(t.targetCode)].filter(Boolean).join(' › '),
      basket: groupName,
      mainName: nameOf(t.targetCode),
    }
  })
  return aggregate(t.id, nameOf(t.targetCode), subs, t.targetCode)
}

const hasGroups = computed(() => props.d.baskets.length > 0)
const restLabel = computed(() => STREAMS[streamOf(props.d)].sourcesTitle)
const roots = computed<Node[]>(() => {
  if (!hasGroups.value) return props.d.rest.map((t) => mainNode(t))
  const groups = props.d.baskets.map((b) =>
    aggregate(
      b.id,
      b.name,
      b.targets.map((t) => mainNode(t, b.name)),
    ),
  )
  if (props.d.rest.length)
    groups.push(
      aggregate(
        'rest',
        restLabel.value,
        props.d.rest.map((t) => mainNode(t, restLabel.value)),
      ),
    )
  return groups
})

// Where we are.
const group = computed(() => (hasGroups.value ? roots.value.find((g) => g.id === path.value.group) : undefined))
const mains = computed(() => (hasGroups.value ? (group.value?.children ?? []) : roots.value))
const main = computed(() => mains.value.find((m) => m.id === path.value.main))
const level = computed<'groups' | 'mains' | 'subs'>(() =>
  main.value ? 'subs' : hasGroups.value && !group.value ? 'groups' : 'mains',
)
const here = computed(() =>
  level.value === 'subs' ? main.value!.children : level.value === 'mains' ? mains.value : roots.value,
)
const rootLabel = computed(() => (hasGroups.value ? 'All groups' : 'All courses'))
const crumbs = computed(() => {
  const c: { label: string; to: QuotaPath | null }[] = [{ label: rootLabel.value, to: {} }]
  if (group.value) c.push({ label: group.value.name, to: { group: group.value.id } })
  if (main.value)
    c.push({
      label: main.value.name,
      to: { group: path.value.group, main: main.value.id },
    })
  c[c.length - 1]!.to = null
  return c
})
type Kind = 'groups' | 'mains' | 'subs' | 'search'
function open(n: Node, kind: Kind, group?: string) {
  if (kind === 'groups') path.value = { group: n.id }
  else if (kind === 'mains') path.value = { group, main: n.id }
}
// The list a level up was emptied away (e.g. a different intakeRule): start over.
watch(here, (h) => {
  if (!h.length && (path.value.group || path.value.main)) path.value = {}
})

// Popup tools: search all placement programs, filter by state, sort.
type Filter = 'all' | QState
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'behind', label: 'Not yet placed' },
  { key: 'ok', label: 'In progress' },
  { key: 'near', label: 'Approaching' },
  { key: 'over', label: 'Over quota' },
  { key: 'full', label: 'Filled' },
]
type Sort = 'state' | 'empty' | 'full' | 'name'
const SORTS: { key: Sort; label: string }[] = [
  { key: 'state', label: 'By state' },
  { key: 'empty', label: 'Emptiest first' },
  { key: 'full', label: 'Fullest first' },
  { key: 'name', label: 'By name' },
]
const query = ref('')
const filter = ref<Filter>('all')
const sort = ref<Sort>('state')
const q = computed(() => (props.expanded ? query.value.trim() : ''))

const allSubs = computed(() =>
  hasGroups.value
    ? roots.value.flatMap((g) => g.children.flatMap((m) => m.children))
    : roots.value.flatMap((m) => m.children),
)
const fill = (n: Node) => (n.quota > 0 ? n.placed / n.quota : 1)
// By state, in the client's order: not yet placed, in progress, approaching, over quota, filled. A group or main
// course sorts by the first of those among its placement courses.
const ORDER: Record<QState, number> = { behind: 0, ok: 1, near: 2, over: 3, full: 4 }
const orderOf = (n: Node) =>
  n.children.length ? (Object.keys(ORDER) as QState[]).filter((k) => n.counts[k] > 0).reduce((m, k) => Math.min(m, ORDER[k]), 9) : ORDER[n.state]
function sorted(list: Node[]) {
  const s = props.expanded ? sort.value : 'state'
  const byName = (a: Node, b: Node) => a.name.localeCompare(b.name, 'en-AU')
  return [...list].sort((a, b) =>
    s === 'name'
      ? byName(a, b)
      : s === 'full'
        ? fill(b) - fill(a) || byName(a, b)
        : s === 'empty'
          ? fill(a) - fill(b) || byName(a, b)
          : orderOf(a) - orderOf(b) || fill(a) - fill(b) || byName(a, b),
  )
}
const searching = computed(() => !!q.value)
function filtered(list: Node[]) {
  const f = props.expanded ? filter.value : 'all'
  return sorted(f === 'all' ? list : list.filter((n) => (n.children.length ? n.counts[f] > 0 : n.state === f)))
}
// What's listed: the current level, and at the top, Other confirmed apart, below the groups.
interface Section {
  key: string
  title?: string
  kind: Kind
  group?: string
  rows: Node[]
}
const sections = computed<Section[]>(() => {
  if (searching.value)
    return [
      {
        key: 'search',
        kind: 'search',
        rows: filtered(allSubs.value.filter((n) => [n.name, n.code, n.trail].some((v) => v?.toLowerCase().includes(q.value.toLowerCase())))),
      },
    ]
  if (level.value !== 'groups')
    return [
      {
        key: 'here',
        kind: level.value,
        group: path.value.group,
        rows: filtered(here.value),
      },
    ]
  const rest = roots.value.find((g) => g.id === 'rest')
  const list: Section[] = [
    {
      key: 'groups',
      kind: 'groups',
      rows: filtered(roots.value.filter((g) => g.id !== 'rest')),
    },
  ]
  if (rest)
    list.push({
      key: 'rest',
      kind: 'groups',
      rows: filtered([rest]),
    })
  return list
})
const total = computed(() => sections.value.reduce((s, x) => s + x.rows.length, 0))
const drill = (kind: Kind) => kind === 'groups' || kind === 'mains'
const pct = (n: Node) => (n.quota > 0 ? Math.round((Math.min(n.placed, n.quota) / n.quota) * 100) : 0)
const QR = 14
const QC = 2 * Math.PI * QR
const stateLabel = (n: Node) =>
  n.state === 'over'
    ? `Over by ${n.placed - n.quota}`
    : n.state === 'full'
    ? 'Filled'
    : n.state === 'near'
      ? `${n.quota - n.placed} left`
      : n.state === 'behind'
        ? 'Not yet placed'
        : `${pct(n)}%`
function subline(n: Node, kind: Kind) {
  if (kind === 'search') return n.trail
  if (kind === 'subs') return n.code
  const count = n.children.length
  const parts = [kind === 'groups' ? `${count} main ${count === 1 ? 'course' : 'courses'}` : `${count} placement ${count === 1 ? 'course' : 'courses'}`]
  if (n.counts.behind) parts.push(`${n.counts.behind} not yet placed`)
  if (n.counts.near) parts.push(`${n.counts.near} approaching`)
  if (n.counts.over) parts.push(`${n.counts.over} over quota`)
  if (n.counts.full) parts.push(`${n.counts.full} filled`)
  return parts.join(' · ')
}
// Table view (popup): every placement target in one sortable table, with its basket and main
// target as columns. The search and the state filter apply; a header click sorts by it.
type View = 'tree' | 'table'
const view = ref<View>(((): View => {
  try {
    return localStorage.getItem('quotaView') === 'table' ? 'table' : 'tree'
  } catch {
    return 'tree'
  }
})())
watch(view, (v) => {
  try {
    localStorage.setItem('quotaView', v)
  } catch {
    /* ignore */
  }
})
const tableMode = computed(() => !!props.expanded && view.value === 'table')
type Col = 'name' | 'main' | 'basket' | 'fill' | 'state'
const tSort = ref<Col>('state')
const tDir = ref<1 | -1>(1)
function sortBy(c: Col) {
  if (tSort.value === c) tDir.value = tDir.value === 1 ? -1 : 1
  else {
    tSort.value = c
    tDir.value = 1
  }
}
const profOf = (code?: string) => (code ? findTarget(code)?.profession : undefined)
// Pick which baskets / main programs the table shows (none picked = all). The main-program list
// follows the picked baskets.
const selBaskets = ref<string[]>([])
const selMains = ref<string[]>([])
const uniq = (xs: (string | undefined)[]) => [...new Set(xs.filter((x): x is string => !!x))]
const basketOptions = computed(() => uniq(allSubs.value.map((n) => n.basket)))
const mainOptions = computed(() =>
  uniq(allSubs.value.filter((n) => !selBaskets.value.length || selBaskets.value.includes(n.basket ?? '')).map((n) => n.mainName)),
)
watch(mainOptions, (opts) => {
  selMains.value = selMains.value.filter((m) => opts.includes(m))
})
type Pick = 'basket' | 'main'
const menu = ref<Pick | null>(null)
const pickRoot = ref<HTMLElement | null>(null)
function toggle(which: Pick, v: string) {
  const list = which === 'basket' ? selBaskets : selMains
  list.value = list.value.includes(v) ? list.value.filter((x) => x !== v) : [...list.value, v]
}
const pickLabel = (sel: string[], all: string) => (!sel.length ? all : sel.length === 1 ? sel[0] : `${sel.length} selected`)
const onDown = (e: MouseEvent) => {
  if (menu.value && pickRoot.value && !pickRoot.value.contains(e.target as globalThis.Node)) menu.value = null
}
onMounted(() => document.addEventListener('mousedown', onDown))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDown))

const tableRows = computed(() => {
  const f = filter.value
  const list = allSubs.value.filter(
    (n) =>
      (f === 'all' || n.state === f) &&
      (!selBaskets.value.length || selBaskets.value.includes(n.basket ?? '')) &&
      (!selMains.value.length || selMains.value.includes(n.mainName ?? '')) &&
      (!q.value || [n.name, n.code, n.mainName, n.basket, profOf(n.code)].some((v) => v?.toLowerCase().includes(q.value.toLowerCase()))),
  )
  const byText = (a?: string, b?: string) => (a ?? '').localeCompare(b ?? '', 'en-AU')
  const cmp: Record<Col, (a: Node, b: Node) => number> = {
    name: (a, b) => byText(a.name, b.name),
    main: (a, b) => byText(a.mainName, b.mainName) || byText(a.name, b.name),
    basket: (a, b) => byText(a.basket, b.basket) || byText(a.mainName, b.mainName),
    fill: (a, b) => fill(a) - fill(b) || byText(a.name, b.name),
    state: (a, b) => ORDER[a.state] - ORDER[b.state] || fill(a) - fill(b) || byText(a.name, b.name),
  }
  return [...list].sort((a, b) => cmp[tSort.value](a, b) * tDir.value)
})
const cols = computed(() =>
  (
    [
      { key: 'name', label: 'Placement course' },
      { key: 'main', label: 'Main course' },
      hasGroups.value ? { key: 'basket', label: 'Group' } : null,
      { key: 'fill', label: 'Placed / quota' },
      { key: 'state', label: 'State' },
    ] as ({ key: Col; label: string } | null)[]
  ).filter((c): c is { key: Col; label: string } => !!c),
)
const emptyText = computed(() =>
  searching.value
    ? 'No placement courses found'
    : filter.value !== 'all' && props.expanded
      ? 'No courses in this state'
      : 'No quotas to show',
)
</script>

<template>
  <div class="qb" :class="{ expanded }">
    <!-- Popup tools, in the system's look: a pill search with the sort beside it, then the
         state filter as a segmented pill with counts (over all placement programs). -->
    <div v-if="expanded" class="tools">
      <div class="tools-row">
        <label class="search">
          <AppIcon name="search" :size="18" />
          <input v-model="query" type="search" placeholder="Search placement course, code or main course" aria-label="Search quotas" />
        </label>
        <div class="view-seg" role="group" aria-label="View">
          <button
            type="button"
            :class="{ on: view === 'tree' }"
            :aria-pressed="view === 'tree'"
            aria-label="Hierarchy view"
            data-hover-tip="Hierarchy: groups, main courses, placement courses"
            @click="view = 'tree'"
          >
            <AppIcon name="hierarchy" :size="18" />
          </button>
          <button
            type="button"
            :class="{ on: view === 'table' }"
            :aria-pressed="view === 'table'"
            aria-label="Table view"
            data-hover-tip="Table: every placement course, with filters and sorting"
            @click="view = 'table'"
          >
            <AppIcon name="table" :size="18" />
          </button>
        </div>
        <label v-if="!tableMode" class="sort">
          <span>Sort:</span>
          <select v-model="sort" aria-label="Sort order">
            <option v-for="o in SORTS" :key="o.key" :value="o.key">{{ o.label }}</option>
          </select>
          <AppIcon name="chevron-down" :size="16" class="sort-chev" />
        </label>
      </div>
      <Teleport defer to="#q-filter-slot">
      <div class="seg" role="group" aria-label="Filter by state">
        <button
          v-for="f in FILTERS"
          :key="f.key"
          type="button"
          :class="{ on: filter === f.key }"
          :aria-pressed="filter === f.key"
          @click="filter = f.key"
        >
          <span v-if="f.key !== 'all'" class="dot" :class="f.key" />
          {{ f.label }}
          <span class="n">{{ f.key === 'all' ? allSubs.length : allSubs.filter((n) => n.state === f.key).length }}</span>
        </button>
      </div>
      </Teleport>
    </div>

    <template v-if="tableMode">
      <div class="t-bar">
        <p class="crumbs found">{{ tableRows.length }} placement {{ tableRows.length === 1 ? 'course' : 'courses' }}{{ q ? ` for “${q}”` : '' }}</p>
        <div ref="pickRoot" class="picks">
          <div v-if="hasGroups" class="pick">
            <button type="button" class="pick-btn" :class="{ set: selBaskets.length, open: menu === 'basket' }" @click="menu = menu === 'basket' ? null : 'basket'">
              <span class="k">Group:</span> {{ pickLabel(selBaskets, 'All') }}
              <AppIcon name="chevron-down" :size="14" />
            </button>
            <div v-if="menu === 'basket'" class="pick-menu">
              <label v-for="o in basketOptions" :key="o" class="opt">
                <input type="checkbox" :checked="selBaskets.includes(o)" @change="toggle('basket', o)" />
                <span>{{ o }}</span>
              </label>
              <button v-if="selBaskets.length" type="button" class="clear" @click="selBaskets = []">Clear</button>
            </div>
          </div>
          <div class="pick">
            <button type="button" class="pick-btn" :class="{ set: selMains.length, open: menu === 'main' }" @click="menu = menu === 'main' ? null : 'main'">
              <span class="k">Main course:</span> {{ pickLabel(selMains, 'All') }}
              <AppIcon name="chevron-down" :size="14" />
            </button>
            <div v-if="menu === 'main'" class="pick-menu">
              <label v-for="o in mainOptions" :key="o" class="opt">
                <input type="checkbox" :checked="selMains.includes(o)" @change="toggle('main', o)" />
                <span>{{ o }}</span>
              </label>
              <button v-if="selMains.length" type="button" class="clear" @click="selMains = []">Clear</button>
            </div>
          </div>
        </div>
      </div>
      <div v-if="tableRows.length" class="t-wrap">
        <table class="q-table">
          <thead>
            <tr>
              <th v-for="c in cols" :key="c.key" :class="`c-${c.key}`" :aria-sort="tSort === c.key ? (tDir === 1 ? 'ascending' : 'descending') : 'none'">
                <button type="button" :class="{ on: tSort === c.key }" @click="sortBy(c.key)">
                  {{ c.label }}
                  <AppIcon name="chevron-down" :size="14" class="s-ico" :class="{ up: tSort === c.key && tDir === -1 }" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in tableRows" :key="n.id">
              <td class="c-name">
                <span class="nm">{{ n.name }}</span>
                <small>{{ [profOf(n.code), n.code].filter(Boolean).join(' · ') }}</small>
              </td>
              <td class="c-main">{{ n.mainName }}</td>
              <td v-if="hasGroups" class="c-basket">{{ n.basket }}</td>
              <td class="c-fill">
                <span class="fig"><b>{{ n.placed }}</b> / {{ n.quota }}</span>
                <span class="t-meter" :class="n.state"><span :style="{ width: `${pct(n)}%` }" /></span>
              </td>
              <td class="c-state">
                <span class="q-state" :class="n.state"
                  ><DvIcon v-if="n.state === 'over'" name="warning" :size="11" />{{ stateLabel(n) }}</span
                >
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="none">{{ emptyText }}</p>
    </template>

    <template v-else>
    <nav v-if="!searching" class="crumbs" aria-label="Location">
      <template v-for="(c, i) in crumbs" :key="i">
        <AppIcon v-if="i" name="chevron-right" :size="16" class="sep" />
        <button v-if="c.to" type="button" class="crumb" @click="path = c.to">
          {{ c.label }}
        </button>
        <span v-else class="crumb current" aria-current="location">{{ c.label }}</span>
      </template>
    </nav>
    <p v-else class="crumbs found">{{ total }} {{ total === 1 ? 'result' : 'results' }} for “{{ q }}”</p>

    <div v-if="total" class="scroll">
      <section
        v-for="sec in sections"
        v-show="sec.rows.length"
        :key="sec.key"
        :class="{ 'rest-part': sec.key === 'rest' }"
      >
        <h4 v-if="sec.title">{{ sec.title }}</h4>
        <ul class="list">
          <li v-for="n in sec.rows" :key="n.id">
            <component
              :is="drill(sec.kind) ? 'button' : 'div'"
              :type="drill(sec.kind) ? 'button' : undefined"
              class="row"
              :class="{ drill: drill(sec.kind) }"
              @click="drill(sec.kind) && open(n, sec.kind, sec.group)"
            >
              <svg
                viewBox="0 0 36 36"
                class="q-ring"
                :class="n.state"
                role="meter"
                :aria-label="n.name"
                :aria-valuenow="n.placed"
                aria-valuemin="0"
                :aria-valuemax="n.quota"
                :data-hover-tip="`${n.name}: ${n.placed} placed out of a quota of ${n.quota}`"
              >
                <circle cx="18" cy="18" :r="QR" class="q-track" />
                <circle cx="18" cy="18" :r="QR" class="q-fill" :stroke-dasharray="`${(pct(n) / 100) * QC} ${QC}`" />
                <path v-if="n.state === 'full'" d="M12.5 18.2l3.6 3.6 7.4-7.6" class="q-check" />
              </svg>
              <span class="name">
                <span class="nm">{{ n.name }}</span>
                <small>{{ subline(n, sec.kind) }}</small>
              </span>
              <span class="fig"
                ><b>{{ n.placed }}</b> / {{ n.quota }}</span
              >
              <span class="q-state" :class="n.state"
                ><DvIcon v-if="n.state === 'over'" name="warning" :size="11" />{{ stateLabel(n) }}</span
              >
              <AppIcon v-if="drill(sec.kind)" name="chevron-right" :size="18" class="go" />
            </component>
          </li>
        </ul>
      </section>
    </div>
    <p v-else class="none">{{ emptyText }}</p>
    </template>
  </div>
</template>

<style scoped>
.qb {
  display: flex;
  flex-direction: column;
  min-height: 0;
}
.tools {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 14px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--c-divider);
}
.tools-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
/* Same pill search as the intake rules page. */
.search {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 14px;
  border-radius: 18px;
  background: #f5f8fb;
  color: var(--c-muted);
}
.search:focus-within {
  box-shadow: inset 0 0 0 1px var(--c-primary);
}
.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  font-size: 14px;
  color: var(--c-text);
}
.search input::placeholder {
  color: var(--c-muted);
}
.sort {
  position: relative;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 36px;
  padding-inline: 14px 10px;
  border-radius: 18px;
  background: #f5f8fb;
  font-size: 13px;
  color: var(--c-muted);
  cursor: pointer;
}
.sort select {
  appearance: none;
  border: 0;
  outline: none;
  background: transparent;
  padding-inline-end: 18px;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
  cursor: pointer;
}
.sort-chev {
  position: absolute;
  inset-inline-end: 10px;
  color: var(--c-primary);
  pointer-events: none;
}
/* Segmented pill like the intake rules page's status filter; a state dot and a count on each. */
.seg {
  align-self: flex-start;
  display: flex;
  padding: 2px;
  border-radius: 16px;
  background: #f5f8fb;
}
.seg button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px;
  white-space: nowrap;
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
.seg .n {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: #e8edf7;
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  text-align: center;
  color: var(--c-muted-2);
}
.seg button.on .n {
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.dot.over {
  background: #e0452b;
}
.dot.behind {
  background: #ec835a;
}
.dot.near {
  background: #fab219;
}
.dot.ok {
  background: var(--c-primary);
}
.dot.full {
  background: #0ca30c;
}
.crumbs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
  margin-bottom: 10px;
  font-size: 13px;
}
.crumbs.found {
  color: var(--c-muted);
}
.sep {
  color: var(--c-muted);
}
.crumb {
  padding: 2px 4px;
  border-radius: 4px;
  color: var(--c-primary);
}
button.crumb:hover {
  background: var(--c-primary-soft);
}
.crumb.current {
  font-weight: 600;
  color: var(--c-text);
}
.scroll {
  max-height: 260px;
  overflow: auto;
  padding-inline-end: 4px;
}
/* In the popup the tools stay put and only the list (or the table) scrolls. */
.qb.expanded {
  flex: 1;
}
.expanded .scroll {
  flex: 0 1 auto;
  min-height: 0;
  max-height: none;
}
.list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
/* Other confirmed, apart from the groups, below them. */
.rest-part:not(:first-child) {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--c-divider);
}
.rest-part h4 {
  margin: 0 8px 6px;
  font-size: 13px;
  font-weight: 700;
  color: var(--c-text);
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  border-radius: 8px;
  font-size: 13px;
  text-align: start;
}
.row.drill {
  cursor: pointer;
}
.row.drill:hover {
  background: var(--c-primary-soft);
}
.name {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.nm,
.name small {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.nm {
  color: var(--c-text);
}
.name small {
  font-size: 12px;
  color: var(--c-muted);
}
.fig {
  flex-shrink: 0;
  color: var(--c-muted-2);
  font-variant-numeric: tabular-nums;
}
.fig b {
  color: var(--c-text);
}
.go {
  color: var(--c-muted);
}
.q-ring {
  flex-shrink: 0;
  width: 30px;
  height: 30px;
}
.q-ring circle {
  fill: none;
  stroke-width: 4;
  transform: rotate(-90deg);
  transform-origin: 50% 50%;
}
.q-track {
  stroke: #e3ebfd;
}
.q-fill {
  stroke: var(--c-primary);
  stroke-linecap: round;
}
.q-ring.near .q-track {
  stroke: #fdf0cf;
}
.q-ring.near .q-fill {
  stroke: #fab219;
}
.q-ring.behind .q-fill {
  stroke: #ec835a;
}
.q-ring.behind .q-track {
  stroke: #ffe6d9;
}
.q-ring.full .q-track {
  stroke: #dcf2dc;
}
.q-ring.full .q-fill {
  stroke: #0ca30c;
}
.q-check {
  fill: none;
  stroke: #0ca30c;
  stroke-width: 2.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.q-state {
  flex-shrink: 0;
  min-width: 58px;
  text-align: center;
  padding: 0 6px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 600;
  color: var(--c-muted-2);
  background: #eef1f8;
}
.q-state.over {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: #ffe1d9;
  color: #c4361b;
}
.q-ring.over .q-track {
  stroke: #ffe1d9;
}
.q-ring.over .q-fill {
  stroke: #e0452b;
}
.q-state.full {
  background: #dcf5ea;
  color: #0a7d0a;
}
.q-state.behind {
  background: #ffe6d9;
  color: #a8441a;
}
.q-state.near {
  background: #fff3c7;
  color: #8a6100;
}
/* View switch: a small segmented pill beside the sort. */
.view-seg {
  display: flex;
  padding: 2px;
  border-radius: 16px;
  background: #e9eef7;
}
.view-seg button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 28px;
  border-radius: 14px;
  color: var(--c-muted-2);
}
.view-seg button.on {
  background: #fff;
  color: var(--c-primary);
  font-weight: 600;
  box-shadow: 0 1px 3px rgba(7, 25, 56, 0.12);
}
/* Basket / main-program pickers above the table, beside the count. */
.t-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.t-bar .crumbs {
  margin: 0;
}
.picks {
  display: flex;
  gap: 8px;
  margin-inline-start: auto;
}
.pick {
  position: relative;
}
.pick-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  max-width: 260px;
  height: 30px;
  padding: 0 8px 0 10px;
  border-radius: 15px;
  background: #f5f8fb;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pick-btn .k {
  font-weight: 400;
  color: var(--c-muted);
}
.pick-btn.set {
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.pick-btn.open {
  box-shadow: inset 0 0 0 1px var(--c-primary);
}
.pick-menu {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-end: 0;
  z-index: 5;
  width: 280px;
  max-height: 300px;
  overflow: auto;
  padding: 6px;
  border-radius: 10px;
  background: #fff;
  box-shadow: var(--shadow-popup);
}
.opt {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 6px;
  font-size: 13px;
  color: var(--c-text);
  cursor: pointer;
}
.opt:hover {
  background: #f5f8fb;
}
.opt input {
  accent-color: var(--c-primary);
}
.clear {
  display: block;
  width: 100%;
  margin-top: 4px;
  padding: 6px 8px;
  border-top: 1px solid var(--c-divider);
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
  text-align: start;
}
/* Table view: soft header, sortable columns, a thin meter under the figures. */
.t-wrap {
  flex: 0 1 auto;
  min-height: 0;
  border: 1px solid #e3e9f6;
  border-radius: 8px;
  overflow: auto;
}
.q-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
.q-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  height: 34px;
  padding: 0 12px;
  background: #f5f7fc;
  border-bottom: 1px solid #e3e9f6;
  text-align: start;
  white-space: nowrap;
}
.q-table th button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--c-muted-2);
}
.q-table th button.on {
  color: var(--c-primary);
}
.s-ico {
  opacity: 0;
  transition: transform 0.15s;
}
.q-table th button:hover .s-ico,
.q-table th button.on .s-ico {
  opacity: 1;
}
.s-ico.up {
  transform: rotate(180deg);
}
.q-table td {
  padding: 8px 12px;
  border-bottom: 1px solid #eef1f7;
  color: var(--c-text);
  vertical-align: middle;
}
.q-table tbody tr:last-child td {
  border-bottom: 0;
}
.q-table tbody tr:hover td {
  background: #fafbff;
}
.q-table .c-name .nm {
  display: block;
  font-weight: 600;
}
.q-table .c-name small {
  display: block;
  font-size: 12px;
  color: var(--c-muted);
}
.q-table .c-main,
.q-table .c-basket {
  color: var(--c-muted-2);
}
.q-table .c-fill,
.q-table .c-state {
  width: 1%;
  white-space: nowrap;
}
.t-meter {
  display: block;
  width: 72px;
  height: 4px;
  margin-top: 4px;
  border-radius: 2px;
  background: #e3ebfd;
  overflow: hidden;
}
.t-meter span {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--c-primary);
}
.t-meter.near {
  background: #fdf0cf;
}
.t-meter.near span {
  background: #fab219;
}
.t-meter.behind {
  background: #ffe6d9;
}
.t-meter.behind span {
  background: #ec835a;
}
.t-meter.full {
  background: #dcf2dc;
}
.t-meter.full span {
  background: #0ca30c;
}
.t-meter.over {
  background: #ffe1d9;
}
.t-meter.over span {
  background: #e0452b;
}
.none {
  padding: 8px;
  font-size: 13px;
  color: var(--c-muted);
}
</style>
