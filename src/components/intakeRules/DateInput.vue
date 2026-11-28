<script setup lang="ts">
// Date field (dd/mm/yyyy): typed, or picked from a one-month calendar in the same style as the
// anchor-date range calendar. Days before `min` are greyed out and can't be picked or typed.
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import { TODAY, fmtDate } from '@/data/intakeRules'

// `taken`: days that already have an intake rule at this desk (24.11) — marked in the calendar and
// not selectable; clicking one offers to go to that intake rule (`goto`).
export interface TakenDay {
  date: string
  id: string
  name: string
  status: string
}
const props = defineProps<{ invalid?: boolean; min?: string; title?: string; taken?: TakenDay[] }>()
const emit = defineEmits<{ goto: [id: string] }>()
const model = defineModel<string>({ default: '' })
const takenOn = (day: string) => props.taken?.find((t) => t.date === day)
const shown = ref<TakenDay | null>(null)

// Weeks start on Monday, as in Australia.
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const root = ref<HTMLElement | null>(null)
const open = ref(false)
const view = ref({ y: 0, m: 0 })
const pad = (n: number) => String(n).padStart(2, '0')
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const tooEarly = (day: string) => !!props.min && day < props.min

function onDay(day: string) {
  const t = takenOn(day)
  if (t) {
    shown.value = t
    return
  }
  pick(day)
}
const monthHasTaken = computed(() => month.value.days.some((d) => d && takenOn(d)))
function show() {
  shown.value = null
  const base = model.value || props.min || TODAY
  view.value = { y: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 }
  open.value = true
}
function shift(delta: number) {
  const d = new Date(view.value.y, view.value.m + delta, 1)
  view.value = { y: d.getFullYear(), m: d.getMonth() }
}
const month = computed(() => {
  const { y, m } = view.value
  // Blank cells before the 1st, counting from Monday (getDay() is 0 for Sunday).
  const first = (new Date(y, m, 1).getDay() + 6) % 7
  const days = new Date(y, m + 1, 0).getDate()
  return {
    title: `${MONTHS[m]} ${y}`,
    days: [...Array<null>(first).fill(null), ...Array.from({ length: days }, (_, i) => iso(y, m, i + 1))],
  }
})
// No going back past the month of `min`.
const canPrev = computed(() => !props.min || iso(view.value.y, view.value.m, 1) > props.min.slice(0, 8) + '01')

function pick(day: string) {
  if (tooEarly(day)) return
  model.value = day
  open.value = false
}

// Typing: the text follows the value; a typed date is read back when the field is left.
const text = ref(fmtDate(model.value))
const typedBad = ref(false)
watch(model, (v) => (text.value = fmtDate(v)))
function commitText() {
  const v = text.value.trim()
  if (!v) {
    model.value = ''
    typedBad.value = false
    return
  }
  const m = v.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/)
  const day = m ? iso(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : ''
  const dt = day ? new Date(day) : null
  typedBad.value = !dt || Number.isNaN(dt.getTime()) || dt.getDate() !== Number(m?.[1]) || tooEarly(day)
  if (!typedBad.value) model.value = day
}

function onDoc(e: MouseEvent) {
  if (open.value && root.value && !root.value.contains(e.target as Node)) open.value = false
}
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
</script>

<template>
  <div ref="root" class="date" @keydown.esc="open = false">
    <div class="dv-input trigger" :class="{ invalid: invalid || typedBad, active: open }" :title="title">
      <input
        v-model="text"
        class="typed"
        placeholder="dd/mm/yyyy"
        aria-label="Date"
        @blur="commitText"
        @keydown.enter.prevent="commitText"
      />
      <button type="button" class="cal" aria-label="Choose from a calendar" @click="open ? (open = false) : show()">
        <DvIcon name="calendar" :size="22" />
      </button>
    </div>

    <div v-if="open" class="pop" role="dialog" aria-label="Choose a date">
      <div class="month-head">
        <button type="button" class="nav" aria-label="Previous month" :disabled="!canPrev" @click="shift(-1)">
          <AppIcon name="chevron-left" :size="20" />
        </button>
        <h4>{{ month.title }}</h4>
        <button type="button" class="nav" aria-label="Next month" @click="shift(1)">
          <AppIcon name="chevron-right" :size="20" />
        </button>
      </div>
      <div class="grid">
        <span v-for="w in WEEKDAYS" :key="w" class="wd">{{ w }}</span>
        <template v-for="(day, i) in month.days" :key="day ?? `e${i}`">
          <span v-if="!day" />
          <button
            v-else
            type="button"
            class="day"
            :class="{ today: day === TODAY, picked: day === model, taken: !!takenOn(day), shown: shown?.date === day }"
            :disabled="tooEarly(day) && !takenOn(day)"
            :data-hover-tip="takenOn(day) ? `Intake rule on this day: ${takenOn(day)!.name} · ${takenOn(day)!.status}` : undefined"
            @click="onDay(day)"
          >
            {{ Number(day.slice(8)) }}
          </button>
        </template>
      </div>
      <!-- A day that already has an intake rule: say which, and offer to go there. -->
      <div v-if="shown" class="taken-card">
        <p>
          There's already an intake rule on {{ fmtDate(shown.date) }}
          <b>{{ shown.name }}</b>
          <span class="st">{{ shown.status }}</span>
        </p>
        <button type="button" class="btn btn-primary sm" @click="emit('goto', shown.id)">
          Go to the intake rule
          <AppIcon name="arrow-right" :size="14" />
        </button>
      </div>
      <div class="foot">
        <button v-if="!tooEarly(TODAY)" type="button" class="link" @click="pick(TODAY)">Today</button>
        <span v-if="monthHasTaken" class="legend"><span class="ldot" />Has an intake rule</span>
        <span v-if="min" class="hint">From today onwards</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.date {
  position: relative;
}
.trigger {
  display: flex;
  align-items: center;
  gap: 8px;
}
.trigger.active {
  border-color: var(--c-primary);
}
.typed {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: 0;
  outline: none;
  background: transparent;
}
.typed::placeholder {
  color: #a3a8bb;
}
.cal {
  display: inline-flex;
  padding: 0;
  color: inherit;
  cursor: pointer;
}
.pop {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-end: 0;
  z-index: 30;
  width: 300px;
  padding: 14px 16px 10px;
  background: #fff;
  border: 1px solid var(--c-border-2);
  border-radius: 12px;
  box-shadow: 0 12px 32px rgba(7, 25, 56, 0.14);
}
.month-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
h4 {
  font-size: 15px;
  font-weight: 700;
  color: var(--c-text);
}
.nav {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  color: var(--c-text);
}
.nav:hover:not(:disabled) {
  background: var(--c-primary-soft);
}
.nav:disabled {
  opacity: 0.3;
  cursor: default;
}
.grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  row-gap: 2px;
  isolation: isolate;
}
.wd {
  padding-bottom: 6px;
  text-align: center;
  font-size: 12px;
  color: var(--c-muted);
}
.day {
  position: relative;
  height: 36px;
  font-size: 14px;
  color: var(--c-text);
  font-variant-numeric: tabular-nums;
}
.day::after {
  content: '';
  position: absolute;
  z-index: -1;
  top: 50%;
  left: 50%;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transform: translate(-50%, -50%);
}
.day:hover:not(:disabled)::after {
  background: var(--c-primary-soft);
}
.day.today {
  font-weight: 700;
  color: var(--c-primary);
}
.day.picked {
  font-weight: 700;
  color: #fff;
}
.day.picked::after {
  background: var(--c-primary);
}
.day.taken {
  color: var(--c-primary-dark);
}
.day.taken::after {
  background: #eef3fe;
}
.day.taken::before {
  content: '';
  position: absolute;
  bottom: 3px;
  left: 50%;
  width: 5px;
  height: 5px;
  margin-left: -2.5px;
  border-radius: 50%;
  background: var(--c-primary);
}
.day.taken:hover::after,
.day.taken.shown::after {
  background: #dce6ff;
  box-shadow: inset 0 0 0 1px #9db8f2;
}
.taken-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  margin-top: 8px;
  padding: 10px 12px;
  border: 1px solid #c9d6f5;
  border-radius: 8px;
  background: #f5f8ff;
  font-size: 13px;
  color: var(--c-text);
}
.taken-card b {
  display: block;
  margin-top: 2px;
}
.taken-card .st {
  font-size: 12px;
  color: var(--c-muted-2);
}
.taken-card .btn.sm {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 28px;
  padding: 0 12px;
  font-size: 13px;
}
.legend {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--c-muted-2);
}
.ldot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--c-primary);
}
.day:disabled {
  color: #c9cdd8;
  cursor: default;
}
.foot {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--c-divider);
}
.link {
  padding: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
}
.hint {
  margin-inline-start: auto;
  font-size: 12px;
  color: var(--c-muted);
}
</style>
