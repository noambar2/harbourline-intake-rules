// Intake rules: catalogs for the create-intake-rule wizard, seed intake rules,
// and an in-memory reactive store. There is no backend — everything resets on reload.
import { reactive, ref } from 'vue'

/** A date as YYYY-MM-DD, in local time. */
const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Today, the real date: the seed intake rules are placed around it (see `rebase`). */
export const TODAY = isoLocal(new Date())
/** The day the seed data was written for; their dates are moved from it to TODAY. */
const SEED_TODAY = '2025-04-07'
const dayNum = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return Math.round(Date.UTC(y!, m! - 1, d!) / 86400000)
}
const addDays = (iso: string, n: number) => {
  if (!iso) return iso
  const t = new Date((dayNum(iso) + n) * 86400000)
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`
}
/** The signed-in user in this mockup: author of new intake rules and of every save. */
export const CURRENT_USER = 'Leah Lund'
/** The signed-in user's admissions desk and stream. A desk lead sees only their own desk's
    intake rules (spec 13.5), and new intake rules default to it (spec 13.1). */
export const MY_DESK = 'Admissions desk Lakeside 0100'
export const MY_DISTRICT = 'Faculty of Science, intake stream 0100'
export const MY_STREAM = 'Undergraduate stream'

// ---------- Streams (spec 13.2) ----------
// Each study stream works differently: Undergraduate builds course groups, Postgraduate sets
// emphases on source courses, Pathways sets the expected placement courses. The mockup switches
// between them from the settings dialog.
export type Stream = 'ba' | 'grad' | 'prep'
export interface StreamInfo {
  label: string
  desk: string
  district: string
  /** The step (and summary section) where the stream's source / expected courses are set. */
  sourcesTitle: string
  sourcesHint: string
  /** The word for the registered applicants, e.g. "Confirmed". */
  stabWord: string
}
export const STREAMS: Record<Stream, StreamInfo> = {
  ba: {
    label: 'Undergraduate stream',
    desk: MY_DESK,
    district: MY_DISTRICT,
    sourcesTitle: 'Other confirmed',
    sourcesHint: 'Main courses that don\'t belong to any course group',
    stabWord: 'Confirmed',
  },
  grad: {
    label: 'Postgraduate stream',
    desk: 'Admissions desk Northgate 0110',
    district: 'Faculty of Business, intake stream 0200',
    sourcesTitle: 'Source courses',
    sourcesHint: 'Source courses: places, expected uptake and expected interviews for each course, with its placement courses underneath',
    stabWord: 'Confirmed',
  },
  prep: {
    label: 'Pathways stream',
    desk: 'Admissions desk Highfield 0410',
    district: 'Faculty of Health, intake stream 0400',
    sourcesTitle: 'Source courses',
    sourcesHint: 'The source courses this stream handles, each with its placement courses underneath',
    stabWord: 'Confirmed',
  },
}
export const streamOf = (d: { stream?: Stream }): Stream => d.stream ?? 'ba'

// Postgraduate-stream placement-course fields (spec 13.2).
export const baseOptions = ['Day', 'Evening']
export const whoCanPlaceOptions = ['All officers', 'Desk lead only', 'Team Lead only']

// ---------- Catalogs ----------

export const districts = [
  'Faculty of Science, intake stream 0100',
  'Faculty of Business, intake stream 0200',
  'Faculty of Engineering, intake stream 0300',
  'Faculty of Health, intake stream 0400',
]

export const desks = [
  'Admissions desk Lakeside 0100',
  'Admissions desk Northgate 0110',
  'Admissions desk Southbank 0210',
  'Admissions desk Coral Bay 0320',
  'Admissions desk Highfield 0410',
]

export const owners = ['Leah Lund', 'Hannah Kim', 'Aaron Shaw', 'David Lowe', 'Mia Patel']

/** Title, job and employee number of each owner, for the summary's signature (spec 13.4). */
export const ownerCards: Record<string, { title: string; role: string; pn: string }> = {
  'Leah Lund': { title: 'Dr', role: 'Admissions Team Lead', pn: '7654321' },
  'Hannah Kim': { title: 'Ms', role: 'Desk lead', pn: '8123456' },
  'Aaron Shaw': { title: 'Dr', role: 'Admissions Manager', pn: '6012345' },
  'David Lowe': { title: 'Mr', role: 'Admissions Team Lead', pn: '7345678' },
  'Mia Patel': { title: 'Ms', role: 'Desk lead', pn: '8456789' },
}
export const ownerSignature = (name: string) => {
  const p = ownerCards[name]
  return p ? `${p.title} ${name}, ${p.role}` : name
}

export const reasonOptions = [
  'Admissions interview',
  'Quota freeze',
  'Campus move hold',
  'Case review hold',
  'Quota code 596846',
  'Late documents hold',
  'Standard interview',
  'One more long example so it wraps to 2 lines',
  'Access plan review hold',
  'Rescheduled appointment',
]

export const forecastOptions = ['Likely to accept', 'Unhappy, may accept', 'Declined preference', 'Unlikely to accept', 'Undecided', 'Unknown']

export const cohortOptions = [
  'Jan 2024 intake',
  'Feb 2024 intake',
  'Mar 2024 intake',
  'Apr 2024 intake',
  'May 2024 intake',
  'Jun 2024 intake',
  'Jul 2024 intake',
  'Aug 2024 intake',
  'Nov 2024 intake',
  'Mar 2025 intake',
  'Aug 2025 intake',
  'Nov 2025 intake',
]

export const anchorTitles = ['Science', 'Business', 'Engineering', 'Health', 'Law', 'Arts', 'Education']

export const placementTypes = ['Deferrals', 'School leavers', 'Awaiting placement', 'Returning students']

/** Tabs shown at an admissions desk — the order is set from the "Desk tab order" popup. */
export const defaultTabOrder = [
  'Enquiries',
  'Approvals',
  'Attendance',
  'Holds',
  'Courses',
  'Manager notes',
  'Committees',
  'Study area',
  'Address',
  'Education',
  'Phones',
  'Applications',
  'Enrolment',
  'Credit transfer',
  'Questionnaires',
  'Desks & tasks',
  'ATAR',
  'Visa status',
  'Activities',
  'Placement data',
  'Offers',
]

export interface CatalogTarget {
  code: string
  name: string
  /** The faculty / discipline the course is grouped under. */
  profession: string
  professionCode: string
  /** How many enrolled students currently sit on this course. */
  stabilized: number
}

export const targetCatalog: CatalogTarget[] = [
  { code: '12345678', name: 'Bachelor of Oral Health - City', profession: 'Dentistry & Oral Health', professionCode: '454', stabilized: 26 },
  { code: '12345690', name: 'Bachelor of Oral Health - North', profession: 'Dentistry & Oral Health', professionCode: '454', stabilized: 14 },
  { code: '2384395', name: 'Bachelor of IT (Networks)', profession: 'Information Technology', professionCode: '49672', stabilized: 31 },
  { code: '3301744', name: 'Bachelor of Hospitality Management', profession: 'Hospitality & Tourism', professionCode: '82463', stabilized: 12 },
  { code: '3302190', name: 'Diploma of Community Services', profession: 'Community Services', professionCode: '532', stabilized: 18 },
  { code: '4410288', name: 'Bachelor of Paramedicine', profession: 'Health Sciences', professionCode: '7346', stabilized: 22 },
  { code: '5512006', name: 'Bachelor of Supply Chain & Logistics', profession: 'Logistics', professionCode: '776', stabilized: 20 },
  { code: '5512140', name: 'Social Work', profession: 'Social Work', professionCode: '34859', stabilized: 17 },
  { code: '6620031', name: 'Software Engineering', profession: 'Software Engineering', professionCode: '1234', stabilized: 9 },
  { code: '6620077', name: 'Bachelor of Cloud Computing', profession: 'Computing & Information Systems', professionCode: '1234', stabilized: 6 },
  { code: '7730412', name: 'Bachelor of Digital Product Management', profession: 'Product Management', professionCode: '2210', stabilized: 8 },
  { code: '7730590', name: 'Data Science', profession: 'Data Science', professionCode: '2215', stabilized: 11 },
  { code: '8840011', name: 'Bachelor of Human Resource Management', profession: 'Human Resources', professionCode: '311', stabilized: 15 },
  { code: '8840033', name: 'Bachelor of Business (General)', profession: 'Business Administration', professionCode: '28923', stabilized: 20 },
  { code: '9950204', name: 'Bachelor of Laws (Honours)', profession: 'Law', professionCode: '755', stabilized: 20 },
]

export function findTarget(code: string | null | undefined): CatalogTarget | undefined {
  return code ? targetCatalog.find((t) => t.code === code) : undefined
}

export const targetLabel = (t: CatalogTarget) => `${t.code} - ${t.name}`

// ---------- Model ----------

export interface AnchorDate {
  id: string
  title: string
  /** ISO yyyy-mm-dd */
  from: string
  to: string
}

/** A course a main course's applicants can be placed into (step "Placement courses"). */
export interface SubTarget {
  id: string
  targetCode: string
  quantity: number | null
  // Who can be placed here: all conditions must hold (e.g. Entry score ≥ 60 and ATAR ≥ 72).
  conditions: Condition[]
  notes: string
  // Postgraduate stream only (spec 13.2): season, follow-up, day / evening session, who can place.
  season?: string
  followUp?: string
  base?: string
  whoCanPlace?: string
}

/** One eligibility condition on an applicant field: field, operator and value. */
export interface Condition {
  id: string
  field: string
  op: ConditionOp | ''
  value: string
}

export type ConditionOp = 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte'

export interface ConditionField {
  key: string
  label: string
  // Numbers can be compared; a list of options can only be equal / not equal, unless its
  // options are in order (ATAR 64 and above).
  options?: string[]
  ordered?: boolean
  // Shorter name for reading a condition back in a chip.
  short?: string
}

export const conditionFields: ConditionField[] = [
  // Spec 13.2.1: Entry score is the course's own entry assessment, ATAR the tertiary admission rank.
  { key: 'entryScore', label: 'Entry score', short: 'Entry score' },
  { key: 'atar', label: 'ATAR', short: 'ATAR', options: ['21', '24', '45', '64', '72', '82', '97'], ordered: true },
  { key: 'prereq', label: 'Prerequisite', short: 'Prerequisite', options: ['Maths Methods', 'Year 12 English', 'Physics', 'Chemistry', 'Biology'] },
]

// Long labels for choosing; short ones for reading a condition back in a table.
export const conditionOps: { key: ConditionOp; label: string; short: string; symbol: string }[] = [
  { key: 'eq', label: 'Equal to', short: 'is', symbol: '=' },
  { key: 'ne', label: 'Not equal to', short: 'is not', symbol: '≠' },
  { key: 'gt', label: 'Greater than', short: 'over', symbol: '>' },
  { key: 'gte', label: 'At least', short: 'at least', symbol: '≥' },
  { key: 'lt', label: 'Less than', short: 'under', symbol: '<' },
  { key: 'lte', label: 'At most', short: 'up to', symbol: '≤' },
]

export const findField = (key: string) => conditionFields.find((f) => f.key === key)
export const opsFor = (field: string) => {
  const f = findField(field)
  return f?.options && !f.ordered ? conditionOps.filter((o) => o.key === 'eq' || o.key === 'ne') : conditionOps
}
export const conditionComplete = (c: Condition) => !!c.field && !!c.op && !!c.value.trim()
export const conditionText = (c: Condition) =>
  `${findField(c.field)?.short ?? findField(c.field)?.label ?? c.field} ${conditionOps.find((o) => o.key === c.op)?.short ?? ''} ${c.value}`

export interface MainTarget {
  id: string
  targetCode: string
  placementType: string
  transferTarget: string
  notes: string
  subTargets: SubTarget[]
  // Postgraduate stream only (spec 13.2): places, expected uptake, expected interviews (percent).
  plans?: number | null
  arrivalPct?: number | null
  interviewPct?: number | null
}

export interface Basket {
  id: string
  name: string
  plans: number | null
  arrivalPct: number | null
  transferPct: number | null
  /** Free-text note on the whole basket. */
  notes: string
  targets: MainTarget[]
}

/** A general note / guideline on the intake rule: a short title and free text. */
export interface Guideline {
  id: string
  title: string
  text: string
}

export interface IntakeRule {
  id: string
  /** The stream it belongs to (undergraduate when not set). */
  stream?: Stream
  /** Free-text name, shown on the intake rules page. */
  name: string
  district: string
  desk: string
  owner: string
  /** ISO yyyy-mm-dd — the intake rule's execution date. */
  date: string
  reasons: string[]
  forecasts: string[]
  cohorts: string[]
  anchors: AnchorDate[]
  tabOrder: string[]
  baskets: Basket[]
  /** Other confirmed — main courses outside the course groups, with their placement courses. */
  rest: MainTarget[]
  /** Notes & guidelines — set on the first wizard step, shown again on the summary. */
  guidelines: Guideline[]
  draft: boolean
  createdBy: string
  /** Who saved it last, and when (updatedAt, updatedTime). */
  updatedBy: string
  /** ISO yyyy-mm-dd */
  updatedAt: string
  /** HH:MM */
  updatedTime: string
  /** Change log (spec 13.5): who changed what, before and after, and when. */
  log: LogEntry[]
  /** A published intake rule edited and saved, but not yet re-published to the desk. */
  unpublishedChanges?: boolean
}

export interface LogEntry {
  id: string
  date: string
  time: string
  by: string
  action: string
  changes: { field: string; before: string; after: string }[]
}

export type IntakeRuleStatus = 'draft' | 'scheduled' | 'active' | 'done'

export const intakeRuleStatusLabel: Record<IntakeRuleStatus, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  active: 'Active today',
  done: 'Completed',
}

export function intakeRuleStatus(d: IntakeRule): IntakeRuleStatus {
  if (d.draft) return 'draft'
  if (d.date > TODAY) return 'scheduled'
  if (d.date === TODAY) return 'active'
  return 'done'
}

export const isPast = (d: IntakeRule) => !d.draft && d.date < TODAY

// ---------- Derived numbers ----------

export function basketStats(b: Basket) {
  const plans = Number(b.plans) || 0
  const arrival = Math.round((plans * (Number(b.arrivalPct) || 0)) / 100)
  const transfer = Math.round((arrival * (Number(b.transferPct) || 0)) / 100)
  const stabilized = b.targets.reduce((s, t) => s + (findTarget(t.targetCode)?.stabilized ?? 0), 0)
  return { plans, arrival, transfer, stabilized, targets: b.targets.length }
}

/** A source / expected course is complete for its stream's own fields (spec 13.2). */
export function sourceValid(t: MainTarget, stream: Stream) {
  if (!t.targetCode) return false
  if (stream === 'prep') return true
  if (stream === 'grad') return hasNum(t.plans) && !!t.placementType
  return !!t.placementType && !!t.transferTarget.trim()
}
/** A placement course is complete for its stream: course and quota, any condition filled. */
export function subValid(s: SubTarget, stream: Stream) {
  if (!s.targetCode || !hasNum(s.quantity)) return false
  return stream === 'prep' || s.conditions.every(conditionComplete)
}

/** The placement-course table's columns per stream (spec 13.2), with their share of the width. */
export function subColumns(stream: Stream): { key: string; label: string; width: string }[] {
  if (stream === 'grad')
    return [
      { key: 'target', label: 'Placement course', width: '15%' },
      { key: 'profession', label: 'Faculty', width: '11%' },
      { key: 'quantity', label: 'Quota', width: '9%' },
      { key: 'season', label: 'Season', width: '8%' },
      { key: 'conditions', label: 'Eligibility', width: '17%' },
      { key: 'followUp', label: 'Follow-up', width: '10%' },
      { key: 'base', label: 'Session', width: '7%' },
      { key: 'whoCanPlace', label: 'Who can place', width: '11%' },
      { key: 'notes', label: 'Notes', width: '12%' },
    ]
  if (stream === 'prep')
    return [
      { key: 'target', label: 'Placement course', width: '30%' },
      { key: 'profession', label: 'Faculty', width: '24%' },
      { key: 'quantity', label: 'Quota', width: '12%' },
      { key: 'notes', label: 'Notes', width: '34%' },
    ]
  return [
    { key: 'target', label: 'Placement course', width: '22%' },
    { key: 'profession', label: 'Faculty', width: '18%' },
    { key: 'quantity', label: 'Places available', width: '10%' },
    { key: 'conditions', label: 'Eligibility', width: '28%' },
    { key: 'notes', label: 'Notes', width: '22%' },
  ]
}

/** An "Other confirmed" course is complete when it and all its placement courses have the required
    fields: course, places available, and any condition fully filled. Notes are optional (spec 13.3). */
export function restTargetValid(t: MainTarget) {
  return (
    !!t.targetCode &&
    !!t.placementType &&
    !!t.transferTarget.trim() &&
    t.subTargets.every((s) => !!s.targetCode && hasNum(s.quantity) && s.conditions.every(conditionComplete))
  )
}

/** A course may sit in one course group only, and not also in "Other confirmed" (spec 13.2, 13.3).
    Returns the warning to show when `code` is already used elsewhere in the intake rule, else ''. */
export function targetConflict(d: IntakeRule, code: string, selfId: string): string {
  if (!code) return ''
  for (const b of d.baskets) {
    if (b.targets.some((t) => t.id !== selfId && t.targetCode === code)) return `Note: this course is already in the course group ${b.name || 'Untitled'}`
  }
  if (d.rest.some((t) => t.id !== selfId && t.targetCode === code)) return 'Note: this course is already in Other confirmed'
  return ''
}

/** Mockup only: "Preview: no intake rule today" — today's intake rules are set aside everywhere (the list,
 *  the calendar's marked days, the one-per-day check), so creating today's intake rule can be tried. */
export const previewNoToday = ref(false)
export const hiddenByPreview = (x: IntakeRule) => previewNoToday.value && x.date === TODAY

/** One intake rule per desk per day (spec 13.1): another intake rule on the same date and desk. */
export const sameDayIntakeRule = (d: IntakeRule) =>
  d.date
    ? intakeRulesState.list.find((x) => x.id !== d.id && x.desk === d.desk && x.date === d.date && !hiddenByPreview(x))
    : undefined

export function intakeRuleTotals(d: IntakeRule) {
  const baskets = d.baskets.length
  const targets = d.baskets.reduce((s, b) => s + b.targets.length, 0)
  const plans = d.baskets.reduce((s, b) => s + (Number(b.plans) || 0), 0)
  return { baskets, targets, plans }
}

// ---------- Live intake-day numbers (mock) ----------
// In the real system these come from SAP pulls (spec 13.4, 13.9). Here they're derived from the
// intake rule itself with a stable pseudo-random spread, so every refresh shows the same picture.
// A past intake rule shows its final numbers; today's shows a day still in progress.

function seeded(key: string) {
  let h = 2166136261
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return ((h >>> 0) % 1000) / 1000
}

/** The day's numbers for one course group or main course, or for the whole intake rule. */
export interface LiveRow {
  /** Confirmed — currently enrolled on the course(s). */
  stabilized: number
  /** Arrived — came to the admissions desk today (still counted if they left). */
  arrived: number
  /** Interviewed — of those who arrived, finished the interview. */
  interviewed: number
  /** Placed — placed so far (the placement courses' quotas filled). */
  placed: number
  /** Transferred — moved to another course today. */
  transferred: number
  /** Not verified — data verification still open. */
  unverified: number
  /** Waiting for interview — the admissions interview still open. */
  waiting: number
  /** Postgraduate stream: places, and the expected arrivals / interviews (numbers, from % of the enrolled). */
  plans: number
  expArrival: number
  expInterview: number
}

export interface LiveStats extends LiveRow {
  /** Per course group and per main course, by id. */
  byId: Record<string, LiveRow>
  /** Placed so far per placement course (by sub-target id), counted against its quota. */
  quotas: Record<string, number>
  /** How far through the intake day it is (0..1); 1 for a past intake rule. */
  dayProgress: number
}

const NOW_HOUR = 13
const DAY_START = 7
const DAY_END = 18

export const hasLiveStats = (d: IntakeRule) => !d.draft && d.date <= TODAY

const emptyRow = (): LiveRow => ({
  stabilized: 0,
  arrived: 0,
  interviewed: 0,
  placed: 0,
  transferred: 0,
  unverified: 0,
  waiting: 0,
  plans: 0,
  expArrival: 0,
  expInterview: 0,
})
function addRow(into: LiveRow, r: LiveRow) {
  for (const k of Object.keys(into) as (keyof LiveRow)[]) into[k] += r[k]
}

/** Mock numbers for the intake day (until SAP is connected). Each main course gets its own;
    a course group and the whole intake rule are their sums. */
export function liveStats(d: IntakeRule): LiveStats {
  const done = d.date < TODAY
  const progress = done ? 1 : 0.55 + seeded(d.id) * 0.15
  const quotas: Record<string, number> = {}
  const byId: Record<string, LiveRow> = {}
  // Every intake rule on the day has an overrun or two (placed past the quota — parallel interviews).
  const withQuota = [...d.baskets.flatMap((b) => b.targets), ...d.rest].flatMap((t) => t.subTargets).filter((x) => Number(x.quantity) >= 2)
  const overrun = new Set([withQuota[Math.min(2, withQuota.length - 1)]?.id, withQuota.length > 9 ? withQuota[9]?.id : undefined])

  function mainRow(t: MainTarget): LiveRow {
    const stabilized = findTarget(t.targetCode)?.stabilized ?? 0
    const r = seeded(t.id + d.id)
    const arrived = Math.round(stabilized * (0.72 + r * 0.2) * progress)
    // Verification and interviews are still open for some of today's arrivals.
    const unverified = done ? 0 : Math.round(arrived * 0.08)
    const waiting = done ? 0 : Math.round(arrived * (0.06 + r * 0.08))
    const interviewed = Math.max(0, arrived - unverified - waiting)
    const transferred = Math.round(arrived * 0.12)
    let placed = 0
    for (const st of t.subTargets) {
      const q = Number(st.quantity) || 0
      const rs = seeded(st.id + d.id)
      // Some quotas fill up, some come close, most are partway.
      quotas[st.id] = overrun.has(st.id)
        ? q + 1 + Math.round(rs)
        : rs > 0.92
          ? q
          : rs > 0.75
            ? Math.max(0, Math.min(q - 1, Math.ceil(q * 0.8)))
            : Math.max(0, Math.min(q - 1, Math.round(q * (0.25 + rs * 0.6) * progress)))
      placed += quotas[st.id]!
    }
    const pctOf = (p: number | null | undefined) => Math.round((stabilized * (Number(p) || 0)) / 100)
    const row: LiveRow = {
      stabilized,
      arrived,
      interviewed,
      placed,
      transferred,
      unverified,
      waiting,
      plans: Number(t.plans) || 0,
      expArrival: pctOf(t.arrivalPct),
      expInterview: pctOf(t.interviewPct),
    }
    byId[t.id] = row
    return row
  }

  const total = emptyRow()
  for (const b of d.baskets) {
    const br = emptyRow()
    for (const t of b.targets) addRow(br, mainRow(t))
    br.plans = Number(b.plans) || 0
    byId[b.id] = br
    addRow(total, br)
  }
  for (const t of d.rest) addRow(total, mainRow(t))
  // A course group's plans are its own (not the courses'); the intake rule's are the groups' and courses'.
  total.plans = d.baskets.reduce((s, b) => s + (Number(b.plans) || 0), 0) + d.rest.reduce((s, t) => s + (Number(t.plans) || 0), 0)

  return {
    ...total,
    byId,
    quotas,
    dayProgress: done ? 1 : (NOW_HOUR - DAY_START) / (DAY_END - DAY_START),
  }
}

/** A quota's state (client's definitions):
 *  Over quota ('over') — placed more than the quota (not blocked: parallel interviews);
 *  Not yet placed ('behind') — none placed yet;
 *  Approaching ('near') — one short of the quota;
 *  Filled ('full') — placed exactly the quota;
 *  In progress ('ok') — everything else. */
export function quotaState(placed: number, quota: number, _dayProgress = 0): 'ok' | 'near' | 'full' | 'behind' | 'over' {
  void _dayProgress
  if (quota <= 0) return placed > 0 ? 'over' : 'ok'
  if (placed > quota) return 'over'
  if (placed === 0) return 'behind'
  if (placed === quota) return 'full'
  if (quota - placed === 1) return 'near'
  return 'ok'
}

// ---------- Formatting ----------

export function fmtDate(iso: string, sep = '/') {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}${sep}${m}${sep}${y}`
}

export const fmtRange = (a: AnchorDate) =>
  a.from || a.to ? `${fmtDate(a.from)} - ${fmtDate(a.to)}` : ''

// ---------- Factories ----------

let seq = 0
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`

export const newSubTarget = (): SubTarget => ({
  id: uid('s'),
  targetCode: '',
  quantity: null,
  conditions: [],
  notes: '',
})

export const newCondition = (): Condition => ({ id: uid('c'), field: '', op: '', value: '' })

export const newMainTarget = (): MainTarget => ({
  id: uid('t'),
  targetCode: '',
  placementType: '',
  transferTarget: '',
  notes: '',
  subTargets: [],
})

export const newBasket = (): Basket => ({
  id: uid('b'),
  name: '',
  plans: null,
  arrivalPct: null,
  transferPct: null,
  notes: '',
  targets: [newMainTarget()],
})

export const newAnchor = (): AnchorDate => ({ id: uid('a'), title: '', from: '', to: '' })

export function emptyIntakeRule(): IntakeRule {
  return {
    id: '',
    name: '',
    district: '',
    desk: '',
    owner: '',
    date: '',
    reasons: [],
    forecasts: [],
    cohorts: [],
    anchors: [],
    tabOrder: [...defaultTabOrder],
    baskets: [],
    rest: [],
    guidelines: [],
    draft: true,
    createdBy: CURRENT_USER,
    updatedBy: CURRENT_USER,
    updatedAt: TODAY,
    updatedTime: '',
    log: [],
  }
}

export const cloneIntakeRule = (d: IntakeRule): IntakeRule => JSON.parse(JSON.stringify(d))

// ---------- Seed ----------

const sub = (targetCode: string, quantity: number, conditions: Condition[], notes: string): SubTarget => ({
  id: uid('s'),
  targetCode,
  quantity,
  conditions,
  notes,
})
const cond = (field: string, op: ConditionOp, value: string): Condition => ({ id: uid('c'), field, op, value })

// Extra placement courses, so a main course that has any shows a realistic, longer list (courses
// with none stay empty, to show the warning state).
const extraSubs: [string, number, [string, ConditionOp, string][], string][] = [
  ['4410288', 4, [['entryScore', 'gte', '70'], ['atar', 'gte', '82']], 'Bridging course'],
  ['3302190', 3, [['entryScore', 'gte', '45']], ''],
  ['5512140', 2, [['entryScore', 'gte', '45']], 'Interview before offer'],
  ['8840011', 6, [['entryScore', 'gte', '40']], ''],
  ['2384395', 5, [['entryScore', 'gte', '60'], ['prereq', 'eq', 'Maths Methods']], 'Coding test'],
  ['7730590', 2, [['entryScore', 'gte', '60'], ['atar', 'gte', '72']], ''],
  ['3301744', 4, [['atar', 'gte', '64']], 'No deferral'],
  ['5512006', 3, [['atar', 'gte', '64']], 'Priority for regional applicants'],
  ['6620031', 2, [['entryScore', 'gte', '70']], ''],
  ['8840033', 5, [['entryScore', 'gte', '40']], 'Late round offer'],
]
const SUBS_PER_TARGET = 8
function withExtras(mainCode: string, subs: SubTarget[]): SubTarget[] {
  if (!subs.length) return subs
  const used = new Set([mainCode, ...subs.map((x) => x.targetCode)])
  const extra = extraSubs
    .filter(([code]) => !used.has(code))
    .slice(0, Math.max(0, SUBS_PER_TARGET - subs.length))
    .map(([code, qty, conds, notes]) => sub(code, qty, conds.map(([f, o, v]) => cond(f, o, v)), notes))
  return [...subs, ...extra]
}

const main = (targetCode: string, transferTarget: string, notes: string, subs: SubTarget[], placementType = 'Deferrals'): MainTarget => ({
  id: uid('t'),
  targetCode,
  placementType,
  transferTarget,
  notes,
  subTargets: withExtras(targetCode, subs),
})

const basket = (
  name: string,
  plans: number,
  arrivalPct: number,
  transferPct: number,
  targets: MainTarget[],
  notes = '',
): Basket => ({
  id: uid('b'),
  name,
  plans,
  arrivalPct,
  transferPct,
  notes,
  targets,
})

const lorem =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'

function seed(): IntakeRule[] {
  const dental = () =>
    basket('Oral Health - my first course group', 154, 80, 80, [
      main('12345678', 'Transfer pool', 'Main course notes: a long note that starts here, with the full main course note in the tooltip.', [
        sub('3301744', 5, [cond('atar', 'gte', '64')], 'No deferral'),
        sub('3302190', 5, [cond('entryScore', 'gte', '60')], 'A really long note here, with plenty to say about this placement'),
        sub('2384395', 5, [cond('atar', 'gte', '64')], 'No deferral'),
        sub('4410288', 5, [cond('atar', 'gte', '64')], 'No deferral'),
      ]),
      main('12345690', 'Transfer pool', 'Second course for the northern clinics.', [
        sub('3301744', 3, [cond('atar', 'gte', '64')], ''),
        sub('4410288', 6, [cond('entryScore', 'gte', '50'), cond('atar', 'eq', '97')], 'Late round offer only'),
      ]),
    ], 'Preferred group for the Oral Health courses. Check with the clinical placements lead before offers go out.')

  const restRows = () => [
    main('9950204', 'Transfer pool', 'Priority for graduate entry; remember to complete form 16A', [
      sub('8840011', 4, [cond('entryScore', 'gte', '50'), cond('atar', 'eq', '97')], 'Priority for pathway graduates'),
      sub('5512140', 3, [cond('atar', 'gte', '64')], 'No deferral'),
    ]),
    main('8840033', 'Transfer pool', 'Priority for pathway graduates', [sub('5512006', 6, [cond('atar', 'gte', '64')], 'No deferral')]),
    main('5512006', 'Deferrals', '', [sub('8840011', 2, [cond('entryScore', 'gte', '40')], 'Late round offer')]),
  ]

  // Only some seeded intake rules carry guidelines; the rest start with none.
  const guidelines: Record<string, Guideline[]> = {
    '1042': [
      {
        id: uid('g'),
        title: 'Offer day guidelines',
        text: 'Be at the admissions desk by 07:30. Make sure every applicant in the first course group has had an admissions interview before placement.\nApplicants without a current access plan approval will not be placed on this day.',
      },
      {
        id: uid('g'),
        title: 'Placement priorities',
        text: 'Give priority to the health courses. Keep 10% of places free for late offers after offer day.',
      },
    ],
    '1045': [
      {
        id: uid('g'),
        title: 'Check with Planning',
        text: 'Before publishing, get sign-off from the Planning team on the second course group quotas.',
      },
    ],
  }
  const withGuidelines = (list: Omit<IntakeRule, 'guidelines'>[]): IntakeRule[] =>
    list.map((d) => ({ ...d, guidelines: guidelines[d.id] ?? [] }))

  return rebase(withGuidelines([
    {
      id: '1042',
      name: 'Oral Health and Business offers - Semester 1',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Leah Lund',
      // Today, so the intake rules page has one to highlight.
      date: SEED_TODAY,
      reasons: ['Admissions interview', 'Quota freeze', 'Campus move hold', 'Quota code 596846'],
      forecasts: ['Likely to accept', 'Unhappy, may accept', 'Declined preference'],
      cohorts: ['Jan 2024 intake', 'Feb 2024 intake', 'Mar 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Science', from: '2025-04-10', to: '2025-05-13' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        dental(),
        basket('Administration, human resources and business operations', 120, 75, 85, [
          main('8840011', 'Business Administration', 'Priority for applicants with work experience.', [sub('8840033', 4, [cond('entryScore', 'gte', '45')], '')]),
          main('5512140', 'Business', '', []),
        ]),
        basket('Software engineering and cloud computing courses', 60, 90, 70, [
          main('6620031', 'Computing', 'Online assessment only.', [sub('2384395', 5, [cond('entryScore', 'gte', '60'), cond('prereq', 'eq', 'Maths Methods')], 'Late round offer only')]),
          main('6620077', 'Computing', '', [sub('2384395', 2, [cond('entryScore', 'gte', '60')], '')]),
        ]),
      ],
      rest: restRows(),
      draft: false,
      createdBy: 'Leah Lund',
      updatedBy: 'David Lowe',
      updatedAt: '2025-04-02',
      updatedTime: '09:42',
      log: [],
    },
    {
      id: '1045',
      name: 'Product management and hospitality - May',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Hannah Kim',
      date: '2025-05-04',
      reasons: ['Standard interview', 'Access plan review hold'],
      forecasts: ['Likely to accept', 'Undecided'],
      cohorts: ['Mar 2025 intake'],
      anchors: [
        { id: uid('a'), title: 'Business', from: '2025-05-04', to: '2025-05-20' },
        { id: uid('a'), title: 'Engineering', from: '2025-05-11', to: '2025-06-01' },
      ],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Product management, strategy and data science', 80, 85, 75, [
          main('7730412', 'Transfer pool', 'Place only applicants with Maths Methods.', [sub('7730590', 4, [cond('entryScore', 'gte', '60'), cond('entryScore', 'lte', '80')], '')]),
          main('7730590', 'Transfer pool', '', []),
        ]),
        basket('Hospitality, tourism and community services', 45, 70, 80, [
          main('3301744', 'Services', '', [sub('3302190', 3, [cond('atar', 'gte', '64')], '')]),
        ]),
      ],
      rest: restRows().slice(0, 2),
      draft: false,
      createdBy: 'Hannah Kim',
      updatedBy: 'Leah Lund',
      updatedAt: '2025-03-28',
      updatedTime: '16:05',
      log: [],
    },
    {
      id: '1047',
      name: 'IT at Coral Bay - June',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'David Lowe',
      date: '2025-06-15',
      reasons: ['Admissions interview'],
      forecasts: ['Unknown'],
      cohorts: ['Aug 2025 intake'],
      anchors: [],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Information Technology', 40, 80, 0, [main('2384395', '', '', [])]),
      ],
      rest: [],
      draft: true,
      createdBy: 'David Lowe',
      updatedBy: 'Hannah Kim',
      updatedAt: '2025-04-06',
      updatedTime: '11:20',
      log: [],
    },
    {
      id: '1038',
      name: 'December round - Lakeside',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Leah Lund',
      date: '2024-12-10',
      reasons: ['Admissions interview', 'Quota freeze', 'Late documents hold'],
      forecasts: ['Likely to accept', 'Unlikely to accept'],
      cohorts: ['Aug 2024 intake', 'Nov 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Health', from: '2024-12-10', to: '2025-01-05' }],
      tabOrder: [...defaultTabOrder],
      baskets: [dental()],
      rest: restRows(),
      draft: false,
      createdBy: 'Leah Lund',
      updatedBy: 'Leah Lund',
      updatedAt: '2024-12-01',
      updatedTime: '18:30',
      log: [],
    },
    {
      id: '1031',
      name: 'Health and HR - Highfield',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Mia Patel',
      date: '2024-08-21',
      reasons: ['Standard interview', 'Rescheduled appointment'],
      forecasts: ['Unhappy, may accept'],
      cohorts: ['May 2024 intake', 'Jun 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Law', from: '2024-08-21', to: '2024-09-15' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Health Sciences', 210, 85, 90, [
          main('4410288', 'Transfer pool', 'Paramedicine places for the clinical schools.', [sub('4410288', 10, [cond('entryScore', 'gte', '50'), cond('atar', 'eq', '97')], '')]),
        ]),
        basket('Human Resources', 70, 80, 80, [main('8840011', '', '', [sub('5512140', 4, [cond('entryScore', 'gte', '45')], '')])]),
      ],
      rest: restRows().slice(1),
      draft: false,
      createdBy: 'Mia Patel',
      updatedBy: 'Mia Patel',
      updatedAt: '2024-08-14',
      updatedTime: '14:12',
      log: [],
    },
    {
      id: '1027',
      name: 'March round - Northgate',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Aaron Shaw',
      date: '2024-03-17',
      reasons: ['Campus move hold'],
      forecasts: ['Declined preference'],
      cohorts: ['Jan 2024 intake'],
      anchors: [],
      tabOrder: [...defaultTabOrder],
      baskets: [basket('Dentistry & Oral Health', 130, 80, 80, [main('12345678', 'Transfer pool', '', [sub('3301744', 5, [cond('atar', 'gte', '64')], '')])])],
      rest: [],
      draft: false,
      createdBy: 'Aaron Shaw',
      updatedBy: 'Aaron Shaw',
      updatedAt: '2024-03-10',
      updatedTime: '10:48',
      log: [],
    },
    {
      id: '1049',
      name: 'July offers - logistics and hospitality',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Aaron Shaw',
      date: '2025-07-06',
      reasons: ['Standard interview', 'Rescheduled appointment'],
      forecasts: ['Likely to accept', 'Undecided'],
      cohorts: ['May 2025 intake', 'Jun 2025 intake'],
      anchors: [{ id: uid('a'), title: 'Education', from: '2025-07-06', to: '2025-07-27' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Logistics and operations', 90, 80, 75, [
          main('5512006', 'Transfer pool', 'Priority for applicants with industry experience.', [
            sub('5512006', 6, [cond('entryScore', 'gte', '40')], ''),
            sub('8840033', 3, [cond('atar', 'gte', '64')], 'Late round offer only'),
          ]),
        ]),
        basket('Hospitality, tourism and services', 50, 85, 80, [
          main('3301744', 'Services', '', [sub('3302190', 4, [cond('entryScore', 'gte', '50')], '')]),
        ]),
      ],
      rest: restRows().slice(0, 1),
      draft: false,
      createdBy: 'Aaron Shaw',
      updatedBy: 'Aaron Shaw',
      updatedAt: '2025-04-01',
      updatedTime: '13:25',
      log: [],
    },
    {
      id: '1051',
      name: 'Software engineering and data - August',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'Mia Patel',
      date: '2025-08-03',
      reasons: ['Admissions interview'],
      forecasts: ['Unknown'],
      cohorts: ['Jun 2025 intake'],
      anchors: [],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Computing', 35, 90, 60, [
          main('6620031', 'Computing', 'Coding test for every applicant.', [sub('2384395', 4, [cond('entryScore', 'gte', '70')], 'Coding test')]),
          main('6620077', '', '', []),
        ]),
      ],
      rest: [],
      draft: true,
      createdBy: 'Mia Patel',
      updatedBy: 'Mia Patel',
      updatedAt: '2025-04-05',
      updatedTime: '17:40',
      log: [],
    },
    {
      id: '1034',
      name: 'October round - health and related courses',
      district: MY_DISTRICT,
      desk: MY_DESK,
      owner: 'David Lowe',
      date: '2024-10-27',
      reasons: ['Admissions interview', 'Quota freeze'],
      forecasts: ['Likely to accept', 'Declined preference'],
      cohorts: ['Jul 2024 intake', 'Aug 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Science', from: '2024-10-27', to: '2024-11-20' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Health Sciences', 180, 85, 90, [
          main('4410288', 'Transfer pool', '', [sub('4410288', 8, [cond('entryScore', 'gte', '50')], '')]),
        ]),
        dental(),
      ],
      rest: restRows(),
      draft: false,
      createdBy: 'David Lowe',
      updatedBy: 'Leah Lund',
      updatedAt: '2024-10-20',
      updatedTime: '08:55',
      log: [],
    },
    ...streamSeeds(),
  ]))
}

// Graduate and preparatory stream intake rules: no course groups — their source / expected
// courses live in `rest`, with the stream's own fields.
function streamSeeds(): Omit<IntakeRule, 'guidelines'>[] {
  const w = (code: string, plans: number, arr: number, intv: number, notes: string, subs: SubTarget[]): MainTarget => ({
    ...main(code, 'Transfer pool', notes, []),
    plans,
    arrivalPct: arr,
    interviewPct: intv,
    subTargets: subs,
  })
  // Graduate placement courses carry conditions (entry score…) like the undergraduate ones.
  const ws = (code: string, qty: number, season: string, conds: Condition[], followUp: string, base: string, who: string, notes: string): SubTarget => ({
    ...sub(code, qty, conds, notes),
    season,
    followUp,
    base,
    whoCanPlace: who,
  })
  const gradTargets = () => [
    w('4410288', 60, 85, 70, 'Priority for graduates of a health degree.', [
      ws('4410288', 12, 'Mar 2025 intake', [cond('entryScore', 'gte', '50')], 'None', 'Day', 'All officers', ''),
      ws('3301744', 8, 'Mar 2025 intake', [cond('entryScore', 'gte', '40')], 'Rescheduled appointment', 'Day', 'Desk lead only', 'Check with the course coordinator'),
      ws('7730590', 5, 'Aug 2025 intake', [cond('entryScore', 'gte', '60')], 'Second interview', 'Evening', 'Team Lead only', 'Suitability test'),
    ]),
    w('8840011', 45, 80, 65, '', [
      ws('8840011', 10, 'Mar 2025 intake', [], 'None', 'Day', 'All officers', ''),
      ws('5512140', 6, 'Mar 2025 intake', [cond('entryScore', 'gte', '40')], 'Refer to the Team Lead', 'Evening', 'Desk lead only', ''),
    ]),
    w('2384395', 30, 90, 75, 'Online assessment for every applicant.', [
      ws('2384395', 9, 'Aug 2025 intake', [cond('entryScore', 'gte', '60')], 'Second interview', 'Evening', 'Team Lead only', 'Coding test'),
    ]),
  ]
  const b = (code: string, notes: string, subs: [string, number, string][]): MainTarget => ({
    ...main(code, 'Transfer pool', notes, []),
    placementType: '',
    subTargets: subs.map(([c, q, n]) => sub(c, q, [], n)),
  })
  const prepTargets = () => [
    b('5512006', 'Combined pathway - as recommended in the pathway file.', [
      ['5512006', 8, ''],
      ['8840033', 5, 'After the pathways coordinator approves'],
    ]),
    b('8840033', '', [
      ['8840033', 6, ''],
      ['3301744', 3, 'Late round offer only'],
    ]),
    b('9950204', 'Special conditions under the pathway rules.', [['9950204', 4, '']]),
  ]
  const base = {
    reasons: ['Admissions interview'],
    forecasts: ['Likely to accept'],
    cohorts: ['Mar 2025 intake'],
    anchors: [],
    tabOrder: [...defaultTabOrder],
    baskets: [],
    draft: false,
    log: [],
  }
  return [
    {
      ...base,
      id: '2011',
      stream: 'grad',
      name: 'Postgraduate offer day - health and business',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Hannah Kim',
      date: SEED_TODAY,
      rest: gradTargets(),
      createdBy: 'Hannah Kim',
      updatedBy: 'Hannah Kim',
      updatedAt: '2025-04-03',
      updatedTime: '12:10',
    },
    {
      ...base,
      id: '2014',
      stream: 'grad',
      name: 'Postgraduate offer day - May',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Mia Patel',
      date: '2025-05-11',
      rest: gradTargets().slice(0, 2),
      createdBy: 'Mia Patel',
      updatedBy: 'Hannah Kim',
      updatedAt: '2025-04-05',
      updatedTime: '09:30',
    },
    {
      ...base,
      id: '2003',
      stream: 'grad',
      name: 'Postgraduate offer day - December',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Hannah Kim',
      date: '2024-12-08',
      rest: gradTargets(),
      createdBy: 'Hannah Kim',
      updatedBy: 'Hannah Kim',
      updatedAt: '2024-12-01',
      updatedTime: '16:40',
    },
    {
      ...base,
      id: '2017',
      stream: 'grad',
      name: 'Postgraduate offer day - June',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Hannah Kim',
      date: '2025-06-08',
      reasons: ['Admissions interview', 'Rescheduled appointment'],
      cohorts: ['Aug 2025 intake'],
      rest: gradTargets().slice(1),
      createdBy: 'Hannah Kim',
      updatedBy: 'Mia Patel',
      updatedAt: '2025-04-02',
      updatedTime: '10:15',
    },
    {
      ...base,
      id: '2020',
      stream: 'grad',
      name: 'Postgraduate offer day - July (draft)',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Mia Patel',
      date: '2025-07-13',
      rest: gradTargets().slice(0, 1),
      draft: true,
      createdBy: 'Mia Patel',
      updatedBy: 'Mia Patel',
      updatedAt: '2025-04-06',
      updatedTime: '14:50',
    },
    {
      ...base,
      id: '1998',
      stream: 'grad',
      name: 'Postgraduate offer day - September',
      district: STREAMS.grad.district,
      desk: STREAMS.grad.desk,
      owner: 'Mia Patel',
      date: '2024-09-15',
      forecasts: ['Likely to accept', 'Undecided'],
      rest: gradTargets(),
      createdBy: 'Mia Patel',
      updatedBy: 'Hannah Kim',
      updatedAt: '2024-09-08',
      updatedTime: '11:30',
    },
    {
      ...base,
      id: '3021',
      stream: 'prep',
      name: 'Pathways program - April intake',
      district: STREAMS.prep.district,
      desk: STREAMS.prep.desk,
      owner: 'Aaron Shaw',
      date: SEED_TODAY,
      rest: prepTargets(),
      createdBy: 'Aaron Shaw',
      updatedBy: 'Aaron Shaw',
      updatedAt: '2025-04-04',
      updatedTime: '11:05',
    },
    {
      ...base,
      id: '3025',
      stream: 'prep',
      name: 'Pathways program - June intake',
      district: STREAMS.prep.district,
      desk: STREAMS.prep.desk,
      owner: 'David Lowe',
      date: '2025-06-22',
      rest: prepTargets().slice(0, 2),
      draft: true,
      createdBy: 'David Lowe',
      updatedBy: 'David Lowe',
      updatedAt: '2025-04-06',
      updatedTime: '15:20',
    },
    {
      ...base,
      id: '3027',
      stream: 'prep',
      name: 'Pathways program - August intake',
      district: STREAMS.prep.district,
      desk: STREAMS.prep.desk,
      owner: 'Aaron Shaw',
      date: '2025-08-17',
      rest: prepTargets(),
      createdBy: 'Aaron Shaw',
      updatedBy: 'David Lowe',
      updatedAt: '2025-04-03',
      updatedTime: '09:10',
    },
    {
      ...base,
      id: '3016',
      stream: 'prep',
      name: 'Pathways program - November intake',
      district: STREAMS.prep.district,
      desk: STREAMS.prep.desk,
      owner: 'David Lowe',
      date: '2024-11-17',
      rest: prepTargets(),
      createdBy: 'David Lowe',
      updatedBy: 'David Lowe',
      updatedAt: '2024-11-10',
      updatedTime: '16:25',
    },
    {
      ...base,
      id: '3011',
      stream: 'prep',
      name: 'Pathways program - July intake',
      district: STREAMS.prep.district,
      desk: STREAMS.prep.desk,
      owner: 'Aaron Shaw',
      date: '2024-07-21',
      rest: prepTargets().slice(1),
      createdBy: 'Aaron Shaw',
      updatedBy: 'Aaron Shaw',
      updatedAt: '2024-07-14',
      updatedTime: '12:00',
    },
  ]
}

// The seed intake rules were written around SEED_TODAY; they're moved to the real date: today's stays
// today, upcoming ones keep their distance ("in 27 days"), and ended ones fall within the last two
// weeks (per desk, latest first: 2, 5, 9 and 13 days ago). Anchor dates and "Last edited" move
// with their intake rule.
function rebase(list: IntakeRule[]): IntakeRule[] {
  const off = (iso: string) => dayNum(iso) - dayNum(SEED_TODAY)
  const shift = dayNum(TODAY) - dayNum(SEED_TODAY)
  const PAST = [-2, -5, -9, -13]
  const pastAt = new Map<string, number>()
  const byDesk = new Map<string, IntakeRule[]>()
  for (const d of list)
    if (d.date && off(d.date) < 0) byDesk.set(d.desk, [...(byDesk.get(d.desk) ?? []), d])
  for (const ds of byDesk.values())
    [...ds].sort((a, b) => b.date.localeCompare(a.date)).forEach((d, i) => pastAt.set(d.id, PAST[i] ?? -14))
  return list.map((d) => {
    if (!d.date) return d
    const o = off(d.date)
    const move = shift + (o < 0 ? pastAt.get(d.id)! - o : 0)
    return {
      ...d,
      date: addDays(d.date, move),
      updatedAt: addDays(d.updatedAt, move),
      anchors: d.anchors.map((a) => ({ ...a, from: addDays(a.from, move), to: addDays(a.to, move) })),
    }
  })
}

// ---------- Store ----------

// A short change history for each seeded intake rule: created, then edited by its last editor.
function seedLog(d: IntakeRule): IntakeRule {
  const created: LogEntry = {
    id: uid('l'),
    date: d.updatedAt,
    time: '08:15',
    by: d.createdBy,
    action: 'Intake rule created',
    changes: [],
  }
  const edited: LogEntry = {
    id: uid('l'),
    date: d.updatedAt,
    time: d.updatedTime,
    by: d.updatedBy,
    action: 'Edited',
    changes: [
      { field: 'Exp. uptake - ' + (d.baskets[0]?.name ?? 'Group 1'), before: '75%', after: `${d.baskets[0]?.arrivalPct ?? 80}%` },
      { field: 'Notes & guidelines', before: 'None', after: d.guidelines[0]?.title ?? 'New note' },
    ],
  }
  return { ...d, log: [edited, created] }
}

export const intakeRulesState = reactive<{ list: IntakeRule[] }>({ list: seed().map(seedLog) })

export const getIntakeRule = (id: string) => intakeRulesState.list.find((d) => d.id === id)
/** A regular officer's "example intake rule" of a stream: today's published one, else the nearest
    upcoming, else the latest past one. */
export function exampleIntakeRule(stream: Stream) {
  const published = intakeRulesState.list.filter((d) => streamOf(d) === stream && !d.draft)
  return (
    published.find((d) => d.date === TODAY) ??
    published.filter((d) => d.date > TODAY).sort((a, b) => a.date.localeCompare(b.date))[0] ??
    published.sort((a, b) => b.date.localeCompare(a.date))[0]
  )
}

const nowTime = () => new Date().toTimeString().slice(0, 5)
const list = (v: string[]) => v.join(', ') || 'None'

/** What changed between two versions, field by field, for the change log. */
function diff(before: IntakeRule, after: IntakeRule): LogEntry['changes'] {
  const out: LogEntry['changes'] = []
  const add = (field: string, a: string, b: string) => a !== b && out.push({ field, before: a || 'None', after: b || 'None' })
  add('Rule name', before.name, after.name)
  add('Date', fmtDate(before.date), fmtDate(after.date))
  add('Desk lead', before.owner, after.owner)
  add('Reasons', list(before.reasons), list(after.reasons))
  add('Forecasts', list(before.forecasts), list(after.forecasts))
  add('Intakes', list(before.cohorts), list(after.cohorts))
  add('Course groups', list(before.baskets.map((b) => b.name)), list(after.baskets.map((b) => b.name)))
  for (const b of after.baskets) {
    const old = before.baskets.find((x) => x.id === b.id)
    if (!old) continue
    add(`Places - ${b.name}`, String(old.plans ?? ''), String(b.plans ?? ''))
    add(`Exp. uptake - ${b.name}`, old.arrivalPct == null ? '' : `${old.arrivalPct}%`, b.arrivalPct == null ? '' : `${b.arrivalPct}%`)
    add(`Exp. transfer - ${b.name}`, old.transferPct == null ? '' : `${old.transferPct}%`, b.transferPct == null ? '' : `${b.transferPct}%`)
    add(`Courses - ${b.name}`, String(old.targets.length), String(b.targets.length))
  }
  add('Other confirmed - courses', String(before.rest.length), String(after.rest.length))
  add('Notes & guidelines', list(before.guidelines.map((g) => g.title)), list(after.guidelines.map((g) => g.title)))
  add('Key dates', list(before.anchors.map((a) => a.title)), list(after.anchors.map((a) => a.title)))
  add('Status', before.draft ? 'Draft' : 'Published', after.draft ? 'Draft' : 'Published')
  return out
}

/** Inserts a new intake rule or replaces an existing one (by id), recording the change in its log.
    Returns the saved id. */
export function saveIntakeRule(d: IntakeRule): string {
  const copy = cloneIntakeRule(d)
  copy.updatedAt = TODAY
  copy.updatedTime = nowTime()
  copy.updatedBy = CURRENT_USER
  const i = copy.id ? intakeRulesState.list.findIndex((x) => x.id === copy.id) : -1
  const prev = i >= 0 ? intakeRulesState.list[i] : undefined
  if (!copy.id) {
    const max = Math.max(1000, ...intakeRulesState.list.map((x) => Number(x.id) || 0))
    copy.id = String(max + 1)
  }
  const entry: LogEntry = {
    id: uid('l'),
    date: TODAY,
    time: copy.updatedTime,
    by: CURRENT_USER,
    action: prev ? 'Edited' : 'Intake rule created',
    changes: prev ? diff(prev, copy) : [],
  }
  if (!prev || entry.changes.length) copy.log = [entry, ...(prev?.log ?? copy.log ?? [])]
  if (i >= 0) intakeRulesState.list.splice(i, 1, copy)
  else intakeRulesState.list.unshift(copy)
  return copy.id
}

/** Deletes an intake rule (today's or a future one; past intake rules are view-only). */
export function deleteIntakeRule(id: string) {
  const i = intakeRulesState.list.findIndex((x) => x.id === id)
  if (i >= 0) intakeRulesState.list.splice(i, 1)
}

/** v-model.number yields '' for an emptied field, so "is filled" must check the type. */
export const hasNum = (v: unknown): v is number => typeof v === 'number' && !Number.isNaN(v)
