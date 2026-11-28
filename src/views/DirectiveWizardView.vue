<script setup lang="ts">
// Create / edit / duplicate an intake rule. Steps follow the Figma flow:
// General settings → Course groups (define groups, then "Placement courses" per main course) → Other confirmed → Summary.
// ?edit=<id> edits an existing intake rule, ?from=<id> starts a copy of one.
import '@/components/directives/directives.css'
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WizardStepper from '@/components/directives/WizardStepper.vue'
import StepGeneral from '@/components/directives/StepGeneral.vue'
import StepBaskets from '@/components/directives/StepBaskets.vue'
import StepTargets from '@/components/directives/StepTargets.vue'
import StepRest from '@/components/directives/StepRest.vue'
import DirectiveSummary from '@/components/directives/DirectiveSummary.vue'
import MetaLine from '@/components/directives/MetaLine.vue'
import {
  cloneDirective,
  emptyDirective,
  getDirective,
  hasNum,
  newBasket,
  restTargetValid,
  saveDirective,
  type Directive,
} from '@/data/directives'

const route = useRoute()
const router = useRouter()

type Stage = 'general' | 'baskets' | 'targets' | 'rest' | 'summary'
// One step per stage: defining the course groups and placing courses into them are separate steps.
const order: Stage[] = ['general', 'baskets', 'targets', 'rest', 'summary']
const STEPS = ['General settings', 'Course groups', 'Placement courses', 'Other confirmed', 'Summary']
const stepOf = (s: Stage) => order.indexOf(s)

const editId = typeof route.query.edit === 'string' ? route.query.edit : ''
const fromId = typeof route.query.from === 'string' ? route.query.from : ''

function initial(): Directive {
  const src = getDirective(editId || fromId)
  if (!src) return emptyDirective()
  const copy = cloneDirective(src)
  if (!editId) {
    // Duplicate: same structure, new intake rule.
    copy.id = ''
    copy.name = copy.name ? `${copy.name} (copy)` : ''
    copy.draft = true
    copy.date = ''
  }
  return copy
}

const d = reactive<Directive>(initial())
const isEdit = !!editId && !!getDirective(editId)
// Shown in the stepper bar before "Step X of 5".
const modeLabel = isEdit
  ? `Editing intake rule #${editId}`
  : fromId
    ? `New intake rule - copy of #${fromId}`
    : 'New intake rule'

// Arriving from a summary link (?step=targets&basket=<group id>) opens straight on that step.
const queryStep = typeof route.query.step === 'string' && (order as string[]).includes(route.query.step) ? (route.query.step as Stage) : null
const stage = ref<Stage>(isEdit && queryStep ? queryStep : 'general')
const focusBasket = ref(typeof route.query.basket === 'string' ? route.query.basket : '')
const reachedIdx = ref(isEdit || fromId ? order.length - 1 : 0)
const step = computed(() => stepOf(stage.value))
const showErrors = ref(false)
const editingBaskets = ref<string[]>([])
const basketsError = ref('')
const stageKey = ref(0) // remounts the step so local UI state resets on navigation

watch(stage, (s) => {
  reachedIdx.value = Math.max(reachedIdx.value, stepOf(s))
  showErrors.value = false
  basketsError.value = ''
  stageKey.value++
  window.scrollTo({ top: 0 })
  if (s === 'baskets' && !d.baskets.length) {
    const b = newBasket()
    d.baskets.push(b)
    editingBaskets.value = [b.id]
  }
})

// --- validation per stage ---
function validGeneral() {
  return (
    !!d.district &&
    !!d.station &&
    !!d.owner &&
    !!d.date &&
    d.reasons.length > 0 &&
    d.forecasts.length > 0 &&
    d.cohorts.length > 0 &&
    d.anchors.every((a) => a.title && a.from && a.to)
  )
}
function validBaskets() {
  if (!d.baskets.length) {
    basketsError.value = 'Add at least one course group'
    return false
  }
  if (editingBaskets.value.length) {
    basketsError.value = 'Save and close every open course group before moving to the next step'
    return false
  }
  return true
}
const validTargets = () =>
  d.baskets.every((b) => b.targets.every((t) => t.subTargets.every((s) => s.targetCode && hasNum(s.quantity))))
const validRest = () => d.rest.every(restTargetValid)

function validate(s: Stage) {
  showErrors.value = true
  if (s === 'general') return validGeneral()
  if (s === 'baskets') return validBaskets()
  if (s === 'targets') return validTargets()
  if (s === 'rest') return validRest()
  return true
}

const errorText = computed(() => {
  if (!showErrors.value) return ''
  if (stage.value === 'general' && !validGeneral()) return 'Fill in all the required fields marked'
  if (stage.value === 'targets' && !validTargets()) return 'Choose a course and fill in "Places available" for every placement course'
  if (stage.value === 'rest' && !validRest()) return 'Complete the required fields on every course before moving to the next step'
  return ''
})

function next() {
  if (!validate(stage.value)) return
  if (stage.value === 'summary') return finish()
  const i = order.indexOf(stage.value)
  stage.value = order[i + 1] ?? 'summary'
}
function back() {
  const i = order.indexOf(stage.value)
  if (i <= 0) router.push(isEdit ? `/${editId}` : '/')
  else stage.value = order[i - 1] ?? 'general'
}
function goStep(i: number) {
  const target = order[i]
  if (!target || i > reachedIdx.value) return
  if (i > step.value && !validate(stage.value)) return
  stage.value = target
}

function onFix(target: 'targets' | 'rest', basketId?: string) {
  focusBasket.value = basketId ?? ''
  stage.value = target
}

function finish() {
  d.draft = false
  const id = saveDirective(d)
  router.push(`/${id}`)
}
function saveDraft() {
  d.draft = true
  const id = saveDirective(d)
  router.push(`/${id}`)
}
</script>

<template>
  <div class="wizard">
    <WizardStepper :steps="STEPS" :current="step" :reached="reachedIdx" :context="modeLabel" @go="goStep" />

    <main class="dv-page">
      <StepGeneral v-if="stage === 'general'" :key="stageKey" :d="d" :show-errors="showErrors" />
      <StepBaskets
        v-else-if="stage === 'baskets'"
        :key="stageKey"
        v-model:editing="editingBaskets"
        :d="d"
        :error="basketsError"
      />
      <StepTargets
        v-else-if="stage === 'targets'"
        :key="stageKey"
        :d="d"
        :show-errors="showErrors"
        :initial-basket="focusBasket || undefined"
      />
      <StepRest v-else-if="stage === 'rest'" :key="stageKey" :d="d" />
      <template v-else>
        <div class="dv-title-row">
          <h1 class="dv-title">Summary</h1>
          <MetaLine :d="d" />
        </div>
        <DirectiveSummary :key="stageKey" :d="d" editable can-fix @edit-rest="stage = 'rest'" @fix="onFix" />
      </template>
    </main>

    <footer class="bar">
      <button type="button" class="draft" @click="saveDraft">Save as draft</button>
      <p v-if="errorText" class="err">{{ errorText }}</p>
      <div class="nav">
        <button type="button" class="btn btn-soft" @click="back">Back</button>
        <button type="button" class="btn btn-primary" @click="next">
          {{ stage === 'summary' ? (isEdit ? 'Save changes' : 'Finish and create rule') : 'Next step' }}
        </button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.wizard {
  min-height: calc(100vh - 56px);
  background: #f9f9fe;
  padding-bottom: 72px;
}
.bar {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 20px;
  height: 72px;
  padding: 0 60px;
  /* Frosted glass: the page shows through, blurred, as it scrolls under the bar. */
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  box-shadow: 0 -1px 0 #eceef5, 0 -6px 16px rgba(7, 25, 56, 0.06);
}
.draft {
  font-size: 13px;
  color: var(--c-primary);
  text-decoration: underline;
}
.err {
  font-size: 13px;
  color: var(--c-danger);
}
.nav {
  display: flex;
  gap: 10px;
  margin-inline-start: auto;
}
.nav .btn {
  min-width: 113px;
}
</style>
