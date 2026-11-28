<script setup lang="ts">
// Wizard step 1 — "General settings": desk & lead, placement data, key dates.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { loadVariants, storeVariants, type Variant } from '@/stores/variants'
import { useRouter } from 'vue-router'
import SearchSelect from './SearchSelect.vue'
import MultiSelect from './MultiSelect.vue'
import DateInput from './DateInput.vue'
import AnchorDatesEditor from './AnchorDatesEditor.vue'
import GuidelinesEditor from './GuidelinesEditor.vue'
import AppIcon from '@/components/AppIcon.vue'
import TabOrderGrid from './TabOrderGrid.vue'
import {
  TODAY,
  cohortOptions,
  fmtDate,
  sameDayIntakeRule,
  hiddenByPreview,
  forecastOptions,
  owners,
  reasonOptions,
  type IntakeRule,
  streamOf,
  STREAMS,
  intakeRulesState,
  intakeRuleStatus,
  intakeRuleStatusLabel,
} from '@/data/intakeRules'

const props = defineProps<{ d: IntakeRule; showErrors?: boolean }>()
const tabsOpen = ref(false)

// The desk's other intake rules: their days are marked in the calendar (24.11) and offer a way there.
const router = useRouter()
const takenDays = computed(() =>
  intakeRulesState.list
    .filter((x) => x.id !== props.d.id && x.desk === props.d.desk && x.date && !hiddenByPreview(x))
    .map((x) => ({ date: x.date, id: x.id, name: x.name || `Intake rule #${x.id}`, status: intakeRuleStatusLabel[intakeRuleStatus(x)] })),
)
// Leaving the wizard goes through its unsaved-changes dialog.
const goto = (id: string) => router.push(`/${id}`)
// One intake rule per desk per day (spec 13.1): the clash shows under the date, and on hover.
const clash = computed(() => sameDayIntakeRule(props.d))
const clashText = computed(() =>
  clash.value ? `This desk already has an intake rule on ${fmtDate(props.d.date)} (#${clash.value.id})` : '',
)

// Reasons / forecasts / intakes are optional: the chosen values are highlighted at the top of the lists
// in the interview screen. Each can be reset on its own, or all three at once.
const highlights = computed(() => [props.d.reasons, props.d.forecasts, props.d.cohorts])

// Variants (24.11), kept per desk.
const variants = ref<Variant[]>(loadVariants(props.d.desk))
const varOpen = ref(false)
const varRoot = ref<HTMLElement | null>(null)
const newName = ref('')
const grad = computed(() => streamOf(props.d) === 'grad')
const variantSummary = (v: Variant) =>
  [...v.reasons, ...v.forecasts, ...(grad.value ? v.cohorts : [])].join(' · ') || 'No values'
function applyVariant(v: Variant) {
  props.d.reasons = [...v.reasons]
  props.d.forecasts = [...v.forecasts]
  if (grad.value) props.d.cohorts = [...v.cohorts]
  varOpen.value = false
}
function saveVariant() {
  const name = newName.value.trim()
  if (!name || !highlights.value.some((x) => x.length)) return
  const v: Variant = { id: `v-${Date.now()}`, name, reasons: [...props.d.reasons], forecasts: [...props.d.forecasts], cohorts: [...props.d.cohorts] }
  variants.value = [...variants.value.filter((x) => x.name !== name), v]
  storeVariants(props.d.desk, variants.value)
  newName.value = ''
  varOpen.value = false
}
function onDoc(e: MouseEvent) {
  if (varOpen.value && varRoot.value && !varRoot.value.contains(e.target as Node)) varOpen.value = false
}
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
function resetAll() {
  props.d.reasons = []
  props.d.forecasts = []
  props.d.cohorts = []
}
</script>

<template>
  <div class="dv-title-row">
    <h1 class="dv-title">General settings</h1>
  </div>

  <div class="dv-card step">
    <section>
      <div class="dv-section-head">
        <h3>Name, desk and lead</h3>
        <small>Give the intake rule a name and choose the admissions desk it's for and who leads it</small>
      </div>
      <label class="dv-field name-field">
        <span class="dv-label">Rule name</span>
        <input v-model="d.name" class="dv-input" placeholder="e.g. April round - Oral Health" />
      </label>
      <div class="grid4">
        <!-- Faculty and desk come from the desk lead's own desk (their stream): always
             filled in, not editable. -->
        <div class="dv-field">
          <span class="dv-label">Faculty</span>
          <span class="dv-input readonly ro-field" :title="d.district">{{ d.district || STREAMS[streamOf(d)].district }}</span>
        </div>
        <div class="dv-field">
          <span class="dv-label">Admissions desk</span>
          <span class="dv-input readonly ro-field" :title="d.desk">{{ d.desk || STREAMS[streamOf(d)].desk }}</span>
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Desk lead</span></span>
          <SearchSelect v-model="d.owner" :options="owners" :invalid="showErrors && !d.owner" />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Date</span></span>
          <DateInput
            v-model="d.date"
            :min="TODAY"
            :title="clashText || undefined"
            :invalid="(showErrors && !d.date) || !!clash"
            :taken="takenDays"
            @goto="goto"
          />
          <span v-if="clash" class="field-msg danger">
            {{ clashText }}
            <button type="button" class="dv-link goto" @click="goto(clash.id)">Go to that intake rule</button>
          </span>
        </div>
      </div>
    </section>

    <!-- Collapsed by default; when open, the tabs are dragged right here. -->
    <section class="tabs-section">
      <button type="button" class="dv-section-head toggle" :aria-expanded="tabsOpen" @click="tabsOpen = !tabsOpen">
        <h3>Desk tab order</h3>
        <AppIcon :name="tabsOpen ? 'chevron-up' : 'chevron-down'" :size="20" class="chev" />
        <small v-if="tabsOpen">The order the tabs appear in at the desk - drag to change</small>
      </button>
      <TabOrderGrid v-if="tabsOpen" :tabs="d.tabOrder" />
    </section>

    <section>
      <div class="dv-section-head with-action">
        <h3>Placement data</h3>
        <small>Values shown highlighted at the top of the lists on the officers' screen. All other values stay available to choose</small>
        <!-- Variants: save the current highlights under a name, or load a saved set (24.11). -->
        <div ref="varRoot" class="variants" @keydown.esc="varOpen = false">
          <button type="button" class="reset-all" :aria-expanded="varOpen" @click="varOpen = !varOpen">
            <AppIcon name="columns" :size="14" />
            Templates
            <AppIcon name="chevron-down" :size="14" />
          </button>
          <div v-if="varOpen" class="var-menu" role="menu">
            <p class="var-title">Load a template</p>
            <button v-for="v in variants" :key="v.id" type="button" class="var-item" role="menuitem" @click="applyVariant(v)">
              <span class="var-name">{{ v.name }}</span>
              <small>{{ variantSummary(v) }}</small>
            </button>
            <p v-if="!variants.length" class="var-empty">No saved templates yet</p>
            <div class="var-save">
              <input v-model="newName" class="dv-input" placeholder="Name for a new template" @keydown.enter.prevent="saveVariant" />
              <button type="button" class="btn btn-primary sm" :disabled="!newName.trim() || !highlights.some((x) => x.length)" @click="saveVariant">
                Save as template
              </button>
            </div>
            <p v-if="!highlights.some((x) => x.length)" class="var-hint">Choose some reasons, forecasts or intakes first to save them as a template</p>
          </div>
        </div>
        <button v-if="highlights.some((v) => v.length)" type="button" class="reset-all" @click="resetAll">
          <AppIcon name="refresh" :size="14" />
          Reset all
        </button>
      </div>
      <div class="grid3" :class="{ two: streamOf(d) !== 'grad' }">
        <div class="dv-field">
          <span class="dv-label">
            Reasons
            <button v-if="d.reasons.length" type="button" class="reset" @click="d.reasons = []">Reset</button>
          </span>
          <MultiSelect v-model="d.reasons" :options="reasonOptions" placeholder="Start typing to search reasons..." />
          <span v-if="!d.reasons.length" class="field-msg warn">No highlighted values set</span>
        </div>
        <div class="dv-field">
          <span class="dv-label">
            Forecasts
            <button v-if="d.forecasts.length" type="button" class="reset" @click="d.forecasts = []">Reset</button>
          </span>
          <MultiSelect v-model="d.forecasts" :options="forecastOptions" placeholder="Start typing to search forecasts..." />
          <span v-if="!d.forecasts.length" class="field-msg warn">No highlighted values set</span>
        </div>
        <!-- Intakes is a postgraduate field only -->
        <div v-if="streamOf(d) === 'grad'" class="dv-field">
          <span class="dv-label">
            Intakes
            <button v-if="d.cohorts.length" type="button" class="reset" @click="d.cohorts = []">Reset</button>
          </span>
          <MultiSelect v-model="d.cohorts" :options="cohortOptions" placeholder="Start typing to search intakes..." />
          <span v-if="!d.cohorts.length" class="field-msg warn">No highlighted values set</span>
        </div>
      </div>
    </section>

    <section>
      <div class="dv-section-head">
        <h3>Key dates</h3>
        <small>Fixed date ranges per faculty</small>
      </div>
      <AnchorDatesEditor :anchors="d.anchors" :show-errors="showErrors" />
    </section>

    <section>
      <div class="dv-section-head">
        <h3>Notes & guidelines</h3>
        <small>Key points, guidelines and general notes for the intake rule</small>
      </div>
      <GuidelinesEditor :items="d.guidelines" editable />
    </section>
  </div>

</template>

<style scoped>
.goto {
  margin-inline-start: 6px;
  font-size: 13px;
}
/* Faculty / desk: read-only, the text centered vertically like the inputs beside them. */
.ro-field {
  display: flex;
  align-items: center;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.with-action {
  display: flex;
  align-items: baseline;
}
.reset-all {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: auto;
  padding: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
}
.reset {
  margin-inline-start: auto;
  padding: 0;
  font-size: 12px;
  color: var(--c-primary);
}
.reset:hover,
.reset-all:hover {
  text-decoration: underline;
}
.variants {
  position: relative;
  margin-inline-start: auto;
}
.variants + .reset-all {
  margin-inline-start: 16px;
}
.variants .reset-all {
  margin-inline-start: 0;
}
.var-menu {
  position: absolute;
  top: calc(100% + 6px);
  inset-inline-end: 0;
  z-index: 30;
  width: 340px;
  padding: 8px;
  background: #fff;
  border: 1px solid var(--c-border-2);
  border-radius: 10px;
  box-shadow: 0 12px 32px rgba(7, 25, 56, 0.14);
}
.var-title {
  padding: 4px 8px;
  font-size: 12px;
  color: var(--c-muted);
}
.var-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;
  padding: 8px;
  border-radius: 6px;
  text-align: start;
}
.var-item:hover {
  background: var(--c-primary-soft);
}
.var-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--c-text);
}
.var-item small {
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 12px;
  color: var(--c-muted-2);
}
.var-empty,
.var-hint {
  padding: 6px 8px;
  font-size: 12px;
  color: var(--c-muted);
}
.var-save {
  display: flex;
  gap: 6px;
  margin-top: 6px;
  padding: 8px 4px 2px;
  border-top: 1px solid var(--c-divider);
}
.var-save .dv-input {
  flex: 1;
  min-width: 0;
  height: 32px;
}
.var-save .btn.sm {
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
  white-space: nowrap;
}
.dv-label:has(.reset) {
  display: flex;
}
.field-msg {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
.field-msg.warn {
  color: #a87400;
}
.field-msg.danger {
  color: var(--c-danger);
}
.step {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-height: 734px;
}
/* A divider between the groups: name / desk / owner with the tab order, placement data,
   anchor dates, and notes. */
.step > section + section:not(.tabs-section) {
  padding-top: 32px;
  border-top: 1px solid var(--c-divider);
}
/* The name takes two of the four columns below it. */
.name-field {
  width: calc(50% - 10px);
  margin-bottom: 20px;
}
.grid4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 20px;
}
.grid3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
  align-items: start;
}
/* Without intakes (not postgraduate): reasons and forecasts share the full row. */
.grid3.two {
  grid-template-columns: repeat(2, 1fr);
}
/* The section title doubles as the open/close control. */
/* Belongs with the desk choice above it, so it sits closer to it. */
.tabs-section {
  margin-top: -8px;
}
.toggle {
  width: 100%;
  padding: 0;
  text-align: start;
  cursor: pointer;
}
.toggle .chev {
  align-self: center;
  margin-inline-start: -4px;
  color: var(--c-text);
}
.toggle[aria-expanded='false'] {
  margin-bottom: 0;
}
.toggle:hover h3 {
  color: var(--c-primary);
}
</style>
