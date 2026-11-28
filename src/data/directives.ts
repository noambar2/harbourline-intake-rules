// Intake rules: catalogues for the create-intake-rule wizard, seed intake rules,
// and an in-memory reactive store. There is no backend — everything resets on reload.
import { reactive } from 'vue'

/** The mockup's "today", so seed intake rules fall cleanly into future / past. */
export const TODAY = '2025-04-07'
/** The signed-in user in this mockup: author of new intake rules and of every save. */
export const CURRENT_USER = 'Leah Lund'

// ---------- Catalogues ----------

export const districts = [
  'Faculty of Science, intake stream 0100',
  'Faculty of Business, intake stream 0200',
  'Faculty of Engineering, intake stream 0300',
  'Faculty of Health, intake stream 0400',
]

export const stations = [
  'Admissions desk Lakeside 0100',
  'Admissions desk Northgate 0110',
  'Admissions desk Southbank 0210',
  'Admissions desk Coral Bay 0320',
  'Admissions desk Highfield 0410',
]

export const owners = ['Leah Lund', 'Hannah Kim', 'Aaron Shaw', 'David Lowe', 'Mia Patel']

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

export const anchorTitles = ['Science', 'Business', 'Health', 'Engineering', 'Arts', 'Law', 'Education']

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
  /** How many confirmed enrolments currently sit on this course. */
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
  { code: '5512140', name: 'Bachelor of Social Work', profession: 'Social Work', professionCode: '34859', stabilized: 17 },
  { code: '6620031', name: 'Bachelor of Software Engineering', profession: 'Software Engineering', professionCode: '1234', stabilized: 9 },
  { code: '6620077', name: 'Bachelor of Cloud Computing', profession: 'Computing & Information Systems', professionCode: '1234', stabilized: 6 },
  { code: '7730412', name: 'Bachelor of Digital Product Management', profession: 'Product Management', professionCode: '2210', stabilized: 8 },
  { code: '7730590', name: 'Bachelor of Data Science', profession: 'Data Science', professionCode: '2215', stabilized: 11 },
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

/** A course a main course's confirmed enrolments can be placed into (step "Placement courses"). */
export interface SubTarget {
  id: string
  targetCode: string
  quantity: number | null
  // Who can be placed here: all eligibility rules must hold (e.g. Entry score ≥ 50 and ATAR = 97).
  conditions: Condition[]
  notes: string
}

/** One eligibility rule on an applicant field: field, operator and value. */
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
}

export const conditionFields: ConditionField[] = [
  { key: 'entryScore', label: 'Entry score' },
  { key: 'profile', label: 'ATAR', options: ['21', '24', '45', '64', '72', '82', '97'], ordered: true },
  { key: 'kaba', label: 'Maths score' },
  { key: 'tzadach', label: 'English score' },
  { key: 'attention', label: 'Interview rating' },
  { key: 'education', label: 'Prerequisite', options: ['Year 12 English', 'Maths Methods', 'Diploma', 'Bachelor degree'] },
]

// Long labels for choosing; short ones for reading a rule back in a table.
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
  `${findField(c.field)?.label ?? c.field} ${conditionOps.find((o) => o.key === c.op)?.short ?? ''} ${c.value}`

export interface MainTarget {
  id: string
  targetCode: string
  placementType: string
  evacTarget: string
  notes: string
  subTargets: SubTarget[]
}

export interface Basket {
  id: string
  name: string
  plans: number | null
  arrivalPct: number | null
  evacPct: number | null
  /** Free-text note on the whole course group. */
  notes: string
  targets: MainTarget[]
}

/** "Other confirmed" — confirmed enrolments outside the course groups, per course.
 * A general note / guideline on the intake rule: a short title and free text. */
export interface Guideline {
  id: string
  title: string
  text: string
}

export interface Directive {
  id: string
  /** Free-text name, shown on the intake rules page. */
  name: string
  district: string
  station: string
  owner: string
  /** ISO yyyy-mm-dd — the intake rule's run date. */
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
  /** Who saved it last, and when (updatedAt). */
  updatedBy: string
  /** ISO yyyy-mm-dd */
  updatedAt: string
}

export type DirectiveStatus = 'draft' | 'scheduled' | 'active' | 'done'

export const directiveStatusLabel: Record<DirectiveStatus, string> = {
  draft: 'Draft',
  scheduled: 'Scheduled',
  active: 'Active today',
  done: 'Completed',
}

export function directiveStatus(d: Directive): DirectiveStatus {
  if (d.draft) return 'draft'
  if (d.date > TODAY) return 'scheduled'
  if (d.date === TODAY) return 'active'
  return 'done'
}

export const isPast = (d: Directive) => !d.draft && d.date < TODAY

// ---------- Derived numbers ----------

export function basketStats(b: Basket) {
  const plans = Number(b.plans) || 0
  const arrival = Math.round((plans * (Number(b.arrivalPct) || 0)) / 100)
  const evac = Math.round((arrival * (Number(b.evacPct) || 0)) / 100)
  const stabilized = b.targets.reduce((s, t) => s + (findTarget(t.targetCode)?.stabilized ?? 0), 0)
  return { plans, arrival, evac, stabilized, targets: b.targets.length }
}

/** An "Other confirmed" course is complete when it and all its placement courses have the required fields. */
export function restTargetValid(t: MainTarget) {
  return (
    !!t.targetCode &&
    !!t.placementType &&
    !!t.evacTarget.trim() &&
    t.subTargets.every(
      (s) => !!s.targetCode && hasNum(s.quantity) && s.conditions.every(conditionComplete) && !!s.notes.trim(),
    )
  )
}

export function directiveTotals(d: Directive) {
  const baskets = d.baskets.length
  const targets = d.baskets.reduce((s, b) => s + b.targets.length, 0)
  const plans = d.baskets.reduce((s, b) => s + (Number(b.plans) || 0), 0)
  return { baskets, targets, plans }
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
  evacTarget: '',
  notes: '',
  subTargets: [],
})

export const newBasket = (): Basket => ({
  id: uid('b'),
  name: '',
  plans: null,
  arrivalPct: null,
  evacPct: null,
  notes: '',
  targets: [newMainTarget()],
})

export const newAnchor = (): AnchorDate => ({ id: uid('a'), title: '', from: '', to: '' })

export function emptyDirective(): Directive {
  return {
    id: '',
    name: '',
    district: '',
    station: '',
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
  }
}

export const cloneDirective = (d: Directive): Directive => JSON.parse(JSON.stringify(d))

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
  ['4410288', 4, [['entryScore', 'gte', '50'], ['profile', 'gte', '82']], 'Bridging course'],
  ['3302190', 3, [['attention', 'gte', '2']], ''],
  ['5512140', 2, [['kaba', 'gte', '45']], 'Interview before offer'],
  ['8840011', 6, [['entryScore', 'gte', '40']], ''],
  ['2384395', 5, [['attention', 'gte', '3'], ['education', 'eq', 'Maths Methods']], 'Coding test'],
  ['7730590', 2, [['entryScore', 'gte', '60'], ['education', 'eq', 'Bachelor degree']], ''],
  ['3301744', 4, [['kaba', 'lte', '49']], 'No deferral'],
  ['5512006', 3, [['profile', 'gte', '64']], 'Priority for regional applicants'],
  ['6620031', 2, [['entryScore', 'gte', '70'], ['tzadach', 'gte', '50']], ''],
  ['8840033', 5, [['kaba', 'gte', '41']], 'Late round offer'],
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

const main = (targetCode: string, evacTarget: string, notes: string, subs: SubTarget[], placementType = 'Deferrals'): MainTarget => ({
  id: uid('t'),
  targetCode,
  placementType,
  evacTarget,
  notes,
  subTargets: withExtras(targetCode, subs),
})

const basket = (
  name: string,
  plans: number,
  arrivalPct: number,
  evacPct: number,
  targets: MainTarget[],
  notes = '',
): Basket => ({
  id: uid('b'),
  name,
  plans,
  arrivalPct,
  evacPct,
  notes,
  targets,
})

function seed(): Directive[] {
  const dental = () =>
    basket('Oral Health - my first course group', 154, 80, 80, [
      main('12345678', 'Transfer pool', 'Main course notes: a long note that starts here, with the full main course note in the tooltip.', [
        sub('3301744', 5, [cond('kaba', 'lte', '49')], 'No deferral'),
        sub('3302190', 5, [cond('attention', 'gte', '2')], 'A really long note here, with plenty to say about this placement'),
        sub('2384395', 5, [cond('kaba', 'lte', '49')], 'No deferral'),
        sub('4410288', 5, [cond('kaba', 'lte', '49')], 'No deferral'),
      ]),
      main('12345690', 'Transfer pool', 'Second course for the northern clinics.', [
        sub('3301744', 3, [cond('kaba', 'lte', '49')], ''),
        sub('4410288', 6, [cond('entryScore', 'gte', '50'), cond('profile', 'eq', '97')], 'Late round offer only'),
      ]),
    ], 'Preferred group for the Oral Health courses. Check with the clinical placements lead before offers go out.')

  const restRows = () => [
    main('9950204', 'Transfer pool', 'Priority for graduate entry; remember to complete form 16A', [
      sub('8840011', 4, [cond('entryScore', 'gte', '50'), cond('profile', 'eq', '97')], 'Priority for pathway graduates'),
      sub('5512140', 3, [cond('kaba', 'lte', '49')], 'No deferral'),
    ]),
    main('8840033', 'Transfer pool', 'Priority for graduate entry', [sub('5512006', 6, [cond('kaba', 'lte', '49')], 'No deferral')]),
    main('5512006', 'Released', '', [sub('8840011', 2, [cond('entryScore', 'gte', '40')], 'Late round offer')]),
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
        text: 'Give priority to graduate-entry courses. Keep 10% of places free for late offers after offer day.',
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
  const withGuidelines = (list: Omit<Directive, 'guidelines'>[]): Directive[] =>
    list.map((d) => ({ ...d, guidelines: guidelines[d.id] ?? [] }))

  return withGuidelines([
    {
      id: '1042',
      name: 'Oral Health and Business offers - Semester 1',
      district: 'Faculty of Science, intake stream 0100',
      station: 'Admissions desk Lakeside 0100',
      owner: 'Leah Lund',
      // Today, so the intake rules page has one to highlight.
      date: TODAY,
      reasons: ['Admissions interview', 'Quota freeze', 'Campus move hold', 'Quota code 596846'],
      forecasts: ['Likely to accept', 'Unhappy, may accept', 'Declined preference'],
      cohorts: ['Jan 2024 intake', 'Feb 2024 intake', 'Mar 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Science', from: '2025-04-10', to: '2025-05-13' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        dental(),
        basket('Administration, human resources and business operations', 120, 75, 85, [
          main('8840011', 'Business', 'Priority for applicants with work experience.', [sub('8840033', 4, [cond('kaba', 'gte', '45')], '')]),
          main('5512140', 'Social Work', '', []),
        ]),
        basket('Software engineering and cloud computing courses', 60, 90, 70, [
          main('6620031', 'Computing', 'Online assessment only.', [sub('2384395', 5, [cond('attention', 'gte', '2')], 'Late round offer only')]),
          main('6620077', 'Computing', '', [sub('2384395', 2, [cond('attention', 'gte', '2')], '')]),
        ]),
      ],
      rest: restRows(),
      draft: false,
      createdBy: 'Leah Lund',
      updatedBy: 'David Lowe',
      updatedAt: '2025-04-02',
    },
    {
      id: '1045',
      name: 'Product management and hospitality - May',
      district: 'Faculty of Business, intake stream 0200',
      station: 'Admissions desk Southbank 0210',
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
          main('7730412', 'Transfer pool', 'Place only applicants with a bachelor degree.', [sub('7730590', 4, [cond('entryScore', 'gte', '60'), cond('education', 'eq', 'Bachelor degree')], '')]),
          main('7730590', 'Transfer pool', '', []),
        ]),
        basket('Hospitality, tourism and community services', 45, 70, 80, [
          main('3301744', 'Services', '', [sub('3302190', 3, [cond('kaba', 'lte', '49')], '')]),
        ]),
      ],
      rest: restRows().slice(0, 2),
      draft: false,
      createdBy: 'Hannah Kim',
      updatedBy: 'Leah Lund',
      updatedAt: '2025-03-28',
    },
    {
      id: '1047',
      name: 'IT at Coral Bay - June',
      district: 'Faculty of Engineering, intake stream 0300',
      station: 'Admissions desk Coral Bay 0320',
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
    },
    {
      id: '1038',
      name: 'December round - Lakeside',
      district: 'Faculty of Science, intake stream 0100',
      station: 'Admissions desk Lakeside 0100',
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
    },
    {
      id: '1031',
      name: 'Health and HR - Highfield',
      district: 'Faculty of Health, intake stream 0400',
      station: 'Admissions desk Highfield 0410',
      owner: 'Mia Patel',
      date: '2024-08-21',
      reasons: ['Standard interview', 'Rescheduled appointment'],
      forecasts: ['Unhappy, may accept'],
      cohorts: ['May 2024 intake', 'Jun 2024 intake'],
      anchors: [{ id: uid('a'), title: 'Law', from: '2024-08-21', to: '2024-09-15' }],
      tabOrder: [...defaultTabOrder],
      baskets: [
        basket('Health Sciences', 210, 85, 90, [
          main('4410288', 'Transfer pool', 'Paramedicine places for the clinical schools.', [sub('4410288', 10, [cond('entryScore', 'gte', '50'), cond('profile', 'eq', '97')], '')]),
        ]),
        basket('Human Resources', 70, 80, 80, [main('8840011', '', '', [sub('5512140', 4, [cond('kaba', 'gte', '45')], '')])]),
      ],
      rest: restRows().slice(1),
      draft: false,
      createdBy: 'Mia Patel',
      updatedBy: 'Mia Patel',
      updatedAt: '2024-08-14',
    },
    {
      id: '1027',
      name: 'March round - Northgate',
      district: 'Faculty of Business, intake stream 0200',
      station: 'Admissions desk Northgate 0110',
      owner: 'Aaron Shaw',
      date: '2024-03-17',
      reasons: ['Campus move hold'],
      forecasts: ['Declined preference'],
      cohorts: ['Jan 2024 intake'],
      anchors: [],
      tabOrder: [...defaultTabOrder],
      baskets: [basket('Oral Health', 130, 80, 80, [main('12345678', 'Transfer pool', '', [sub('3301744', 5, [cond('kaba', 'lte', '49')], '')])])],
      rest: [],
      draft: false,
      createdBy: 'Aaron Shaw',
      updatedBy: 'Aaron Shaw',
      updatedAt: '2024-03-10',
    },
  ])
}

// ---------- Store ----------

export const directivesState = reactive<{ list: Directive[] }>({ list: seed() })

export const getDirective = (id: string) => directivesState.list.find((d) => d.id === id)

/** Inserts a new intake rule or replaces an existing one (by id). Returns the saved id. */
export function saveDirective(d: Directive): string {
  const copy = cloneDirective(d)
  copy.updatedAt = TODAY
  copy.updatedBy = CURRENT_USER
  if (!copy.id) {
    const max = Math.max(1000, ...directivesState.list.map((x) => Number(x.id) || 0))
    copy.id = String(max + 1)
  }
  const i = directivesState.list.findIndex((x) => x.id === copy.id)
  if (i >= 0) directivesState.list.splice(i, 1, copy)
  else directivesState.list.unshift(copy)
  return copy.id
}

/** v-model.number yields '' for an emptied field, so "is filled" must check the type. */
export const hasNum = (v: unknown): v is number => typeof v === 'number' && !Number.isNaN(v)
