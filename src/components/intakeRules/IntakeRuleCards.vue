<script setup lang="ts">
// IntakeRules on the main page, as a grid of cards or as table rows. Clicking one opens it.
// Today's intakeRule stands out in both.
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import IntakeRuleStatusBadge from './IntakeRuleStatusBadge.vue'
import ConfirmDelete from './ConfirmDelete.vue'
import { TODAY, deleteIntakeRule, isPast, ownerCards, intakeRuleStatus, fmtDate, type IntakeRule } from '@/data/intakeRules'

const props = withDefaults(defineProps<{ rows: IntakeRule[]; empty: string; editable?: boolean; past?: boolean; view?: 'cards' | 'table'; noToday?: boolean }>(), {
  view: 'cards',
})
const router = useRouter()

const DAY = 24 * 60 * 60 * 1000

function relative(d: IntakeRule) {
  if (!d.date) return 'No date set yet'
  const days = Math.round((new Date(d.date).getTime() - new Date(TODAY).getTime()) / DAY)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days > 0) return `In ${days} days`
  if (days === -1) return 'Yesterday'
  return `${-days} days ago`
}
const isToday = (d: IntakeRule) => d.date === TODAY
// Per row: an ended intakeRule is view-only even in an editable list (a search across all of them).
const ended = (d: IntakeRule) => props.past || isPast(d)
const canEdit = (d: IntakeRule) => props.editable && !ended(d)

const open = (d: IntakeRule) => router.push(`/${d.id}`)
// No intake rule today: an empty card in today's place, with "Create today's intake rule" (the date set).
const createToday = () => router.push({ path: '/new', query: { date: TODAY } })
const edit = (d: IntakeRule) => router.push({ path: '/new', query: { edit: d.id } })
// The up-to-date summary page as a PDF: the intakeRule page opens and prints itself.
const pdf = (d: IntakeRule) => router.push({ path: `/${d.id}`, query: { print: '1' } })
// Today's and future intakeRules can be deleted (editable lists); past ones are view-only.
const toDelete = ref<IntakeRule | null>(null)
function confirmDelete() {
  if (toDelete.value) deleteIntakeRule(toDelete.value.id)
  toDelete.value = null
}

</script>

<template>
  <template v-if="rows.length || noToday">
    <!-- Cards -->
    <div v-if="view === 'cards'" class="grid">
      <article
        v-if="noToday"
        class="dcard empty-today"
        role="button"
        tabindex="0"
        aria-label="Create today's intake rule"
        @click="createToday"
        @keydown.enter="createToday"
      >
        <span class="today-tag">Today · {{ fmtDate(TODAY) }}</span>
        <h3 class="et-title">No intake rule set for today</h3>
        <p class="et-sub">Officers at the desk currently see "No intake rule set for today".</p>
        <span class="et-link">
          Create today's intake rule
          <AppIcon name="chevron-right" :size="16" />
        </span>
      </article>
      <article
        v-for="d in rows"
        :key="d.id"
        class="dcard"
        :class="{ past: ended(d), draft: d.draft, today: isToday(d) }"
        tabindex="0"
        @click="open(d)"
        @keydown.enter="open(d)"
      >
        <span v-if="isToday(d)" class="today-tag">Today</span>
        <!-- Name and date lead; status and number follow in smaller type. -->
        <header class="top">
          <h3 class="name">{{ d.name || d.desk || 'Untitled' }}</h3>
          <span class="acts" @click.stop>
            <button class="act" title="Download summary (PDF)" aria-label="Download summary (PDF)" @click="pdf(d)">
              <DvIcon name="download" :size="16" />
            </button>
            <button v-if="canEdit(d)" class="act" title="Edit" aria-label="Edit" @click="edit(d)">
              <DvIcon name="edit" :size="16" />
            </button>
            <button v-if="canEdit(d)" class="act del" title="Delete" aria-label="Delete" @click="toDelete = d">
              <DvIcon name="trash" :size="16" />
            </button>
          </span>
        </header>

        <!-- Date and status share a row, so the card stays short. -->
        <div class="date">
          <span class="cal"><DvIcon name="calendar" :size="16" /></span>
          <span class="when">
            <b>{{ d.date ? fmtDate(d.date) : '-' }}</b>
            <small>{{ relative(d) }}</small>
          </span>
          <span class="meta">
            <IntakeRuleStatusBadge :status="intakeRuleStatus(d)" subtle />
            <span class="id">#{{ d.id }}</span>
          </span>
        </div>

        <footer class="foot">
          <span class="owner" title="Desk lead">
            <template v-if="d.owner">{{ ownerCards[d.owner]?.title }} {{ d.owner }}</template>
            <template v-else>No lead</template>
          </span>
          <span class="updated">Edited {{ fmtDate(d.updatedAt) }} · {{ d.updatedBy }}</span>
        </footer>
      </article>
    </div>

    <!-- Table: the same look as the tables on the applicant screen (.table in main.css). -->
    <div v-else class="table-wrap">
      <table class="table clickable dtable">
        <thead>
          <tr>
            <th>Rule name</th>
            <th>Date</th>
            <th>Lead</th>
            <th>Last edited</th>
            <th>Status</th>
            <th class="acts-col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-if="noToday"
            class="empty-row"
            tabindex="0"
            aria-label="Create today's intake rule"
            @click="createToday"
            @keydown.enter="createToday"
          >
            <td colspan="6">
              <span class="er">
                <span class="today-tag">Today · {{ fmtDate(TODAY) }}</span>
                <b>No intake rule set for today</b>
                <span class="er-sub">Officers at the desk see "No intake rule set for today".</span>
                <span class="et-link">
                  Create today's intake rule
                  <AppIcon name="chevron-right" :size="16" />
                </span>
              </span>
            </td>
          </tr>
          <tr
            v-for="d in rows"
            :key="d.id"
            :class="{ past: ended(d), today: isToday(d) }"
            tabindex="0"
            @click="open(d)"
            @keydown.enter="open(d)"
          >
            <td class="name">
              <span class="l1">{{ d.name || '-' }}</span>
              <small>#{{ d.id }}</small>
            </td>
            <td>
              <span class="l1">{{ d.date ? fmtDate(d.date) : '-' }}</span>
              <small :class="{ now: isToday(d) }">{{ relative(d) }}</small>
            </td>
            <td>{{ d.owner || '-' }}</td>
            <td>
              <span class="l1">{{ fmtDate(d.updatedAt) }}</span>
              <small>by {{ d.updatedBy }}</small>
            </td>
            <td><IntakeRuleStatusBadge :status="intakeRuleStatus(d)" /></td>
            <td class="row-acts" @click.stop>
              <button class="act" title="Download summary (PDF)" aria-label="Download summary (PDF)" @click="pdf(d)">
                <DvIcon name="download" :size="16" />
              </button>
              <button v-if="canEdit(d)" class="act" title="Edit" aria-label="Edit" @click="edit(d)">
                <DvIcon name="edit" :size="16" />
              </button>
              <button v-if="canEdit(d)" class="act del" title="Delete" aria-label="Delete" @click="toDelete = d">
                <DvIcon name="trash" :size="16" />
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </template>
  <p v-else class="none">{{ empty }}</p>
  <ConfirmDelete v-if="toDelete" :d="toDelete" @confirm="confirmDelete" @close="toDelete = null" />
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
  gap: 12px;
}
.dcard {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 14px;
  border: 1px solid var(--c-border-2);
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
}
.dcard:hover,
.dcard:focus-visible {
  outline: none;
  border-color: #b9c9ff;
  box-shadow: 0 8px 24px rgba(13, 45, 143, 0.1);
  transform: translateY(-2px);
}
.dcard {
  position: relative;
}
/* Today's intake rule: a blue frame, a soft tint and a "Today" tag on the corner. */
.dcard.today {
  border: 2px solid var(--c-primary);
  background: linear-gradient(180deg, #f1f5ff 0%, #fff 60%);
  box-shadow: 0 6px 20px rgba(0, 70, 254, 0.12);
}
.today-tag {
  position: absolute;
  top: -11px;
  inset-inline-start: 16px;
  padding: 2px 10px;
  border-radius: 10px;
  background: var(--c-primary);
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}
/* No intake rule today: a dashed card in today's place, the way to create one inside it. */
/* Today's free slot: blue like today's card, but an outline of short, widely spaced dashes (drawn as an
   SVG, since a CSS dashed border can't set the gap) on a pale tint — a place for an intake rule, not one. */
.dcard.empty-today {
  align-items: flex-start;
  gap: 6px;
  border: 0;
  padding: 14px 16px;
  background:
    url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25'%3e%3crect width='100%25' height='100%25' rx='12' ry='12' fill='none' stroke='%237d9bf0' stroke-width='3' stroke-dasharray='6 9'/%3e%3c/svg%3e"),
    #f6f8ff;
  cursor: pointer;
}
/* The whole card creates today's intakeRule: a deeper tint on hover. */
.dcard.empty-today:hover,
.dcard.empty-today:focus-visible {
  background-color: #ebf0ff;
  box-shadow: none;
  transform: none;
}
.et-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  align-self: flex-end;
  margin-top: auto;
  font-size: 14px;
  font-weight: 600;
  color: var(--c-primary);
}
.dcard.empty-today:hover .et-link {
  text-decoration: underline;
}
.et-title {
  margin-top: 4px;
  font-size: 16px;
  font-weight: 700;
  color: var(--c-brand);
}
.et-sub {
  font-size: 13px;
  color: var(--c-muted-2);
}
.dtable tbody tr.empty-row {
  cursor: pointer;
}
/* Table: the same free slot as a row — the dashed blue outline on a pale tint, the whole row clickable. */
.dtable tbody tr.empty-row td {
  padding: 6px;
  background: #fff;
}
.empty-row .er {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background:
    url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' width='100%25' height='100%25'%3e%3crect width='100%25' height='100%25' rx='10' ry='10' fill='none' stroke='%237d9bf0' stroke-width='3' stroke-dasharray='6 9'/%3e%3c/svg%3e"),
    #f6f8ff;
  font-size: 14px;
}
.dtable tbody tr.empty-row:hover .er,
.dtable tbody tr.empty-row:focus-visible .er {
  background-color: #ebf0ff;
}
.dtable tbody tr.empty-row:focus-visible {
  outline: none;
}
.empty-row .today-tag {
  position: static;
}
.empty-row .er b {
  color: var(--c-brand);
}
.er-sub {
  overflow: hidden;
  font-size: 13px;
  color: var(--c-muted-2);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.empty-row .et-link {
  flex-shrink: 0;
  margin-top: 0;
  margin-inline-start: auto;
}
.dtable tbody tr.empty-row:hover .et-link {
  text-decoration: underline;
}
.dcard.draft {
  border-style: dashed;
}
.dcard.past {
  background: #fbfbfd;
}
.top {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}
.top .name {
  flex: 1;
  min-width: 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  padding-top: 3px;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.35;
  color: var(--c-brand);
}
.id {
  font-size: 13px;
  color: var(--c-muted);
}
.acts {
  display: flex;
  margin-inline-start: auto;
}
.act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--c-primary);
  opacity: 0.7;
}
.act:hover {
  opacity: 1;
  background: var(--c-primary-soft);
}
.act.del:hover {
  background: #ffe8eb;
  color: var(--c-danger);
}
.meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 2px;
  margin-inline-start: auto;
  font-size: 12px;
}
.meta .id {
  font-size: 12px;
}
.date {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cal {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 8px;
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.past .cal {
  background: #eff1f4;
  color: var(--c-muted-2);
}
.date b {
  display: block;
  font-size: 15px;
  font-weight: 700;
}
.date small {
  font-size: 12px;
  color: var(--c-muted);
}
.foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 4px 8px;
  margin-top: auto;
  padding-top: 8px;
  border-top: 1px solid var(--c-divider);
  font-size: 13px;
}
.owner {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}
.updated {
  font-size: 12px;
  color: var(--c-muted);
}
/* Fixed columns, so the future and past tables line up; long values end in "…". */
.dtable {
  table-layout: fixed;
  /* A notch under the applicant tables' 16px, so a intakeRule's long desk and compound fit. */
  font-size: 14px;
}
.dtable th:nth-child(1) { width: 32%; }
.dtable th:nth-child(2) { width: 16%; }
.dtable th:nth-child(3) { width: 16%; }
.dtable th:nth-child(4) { width: 18%; }
.dtable th:nth-child(5) { width: 128px; }
.dtable th.acts-col { width: 116px; }
/* All columns aligned to the start (left); name, date and last edit carry a second, smaller line. */
.dtable th,
.dtable td {
  text-align: start;
}
.dtable td {
  height: auto;
  padding-block: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dtable .l1 {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dtable tbody tr + tr td {
  border-top: 1px solid var(--c-divider);
}
.dtable tbody tr:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: -2px;
}
.dtable tbody tr.past td {
  color: var(--c-muted-2);
}
/* Today's row: tinted, with a blue bar on its start edge. */
.dtable tbody tr.today td {
  background: #eef3ff;
}
.dtable tbody tr.today td:first-child {
  box-shadow: inset -3px 0 0 var(--c-primary);
}
.dtable .name {
  font-size: 14px;
  font-weight: 600;
  color: var(--c-brand);
}
.dtable small {
  display: block;
  font-size: 12px;
  font-weight: 400;
  color: var(--c-muted);
}
.dtable small.now {
  font-weight: 700;
  color: var(--c-primary);
}
.row-acts {
  white-space: nowrap;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.none {
  padding: 40px 0;
  text-align: center;
  color: var(--c-muted);
}
</style>
