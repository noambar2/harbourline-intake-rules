<script setup lang="ts">
// Create / edit / duplicate a intakeRule. Steps follow the Figma flow:
// General settings → Course groups (define groups, then "Placement courses" per main course) → Other confirmed → Summary.
// ?edit=<id> edits an existing intakeRule, ?from=<id> starts a copy of one.
import '@/components/intakeRules/intakeRules.css'
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/AppIcon.vue'
import { stream } from '@/stores/stream'
import WizardStepper from '@/components/intakeRules/WizardStepper.vue'
import StepGeneral from '@/components/intakeRules/StepGeneral.vue'
import StepBaskets from '@/components/intakeRules/StepBaskets.vue'
import StepTargets from '@/components/intakeRules/StepTargets.vue'
import StepRest from '@/components/intakeRules/StepRest.vue'
import IntakeRuleSummary from '@/components/intakeRules/IntakeRuleSummary.vue'
import MetaLine from '@/components/intakeRules/MetaLine.vue'
import ConfirmDialog from '@/components/intakeRules/ConfirmDialog.vue'
import { openEditsCount } from '@/components/intakeRules/openEdits'
import {
  STREAMS,
  streamOf,
  sourceValid,
  subValid,
  cloneIntakeRule,
  emptyIntakeRule,
  getIntakeRule,
  hasNum,
  restTargetValid,
  sameDayIntakeRule,
  saveIntakeRule,
  type IntakeRule,
} from '@/data/intakeRules'

const route = useRoute()
const router = useRouter()

type Stage = 'general' | 'baskets' | 'targets' | 'rest' | 'summary'

const editId = typeof route.query.edit === 'string' ? route.query.edit : ''

// A new intakeRule starts in the selected stream, on its desk and compound (spec 13.1).
function initial(): IntakeRule {
  const src = getIntakeRule(editId)
  if (src) return cloneIntakeRule(src)
  const info = STREAMS[stream.value]
  // "Create today's intake rule" opens with the date already set.
  const date = typeof route.query.date === 'string' ? route.query.date : ''
  return { ...emptyIntakeRule(), stream: stream.value, district: info.district, desk: info.desk, ...(date ? { date } : {}) }
}

const d = reactive<IntakeRule>(initial())
const div = streamOf(d)

// Unsaved changes: the intakeRule as last saved (or as opened) vs. now.
const snapshot = ref(JSON.stringify(d))
const dirty = computed(() => JSON.stringify(d) !== snapshot.value)
function revert() {
  Object.assign(d, JSON.parse(snapshot.value))
  stageKey.value++
}

// One step per stage. Undergraduate: course groups, their placement courses, then Other confirmed. Postgraduate / Pathways: their
// source / predicted courses, then those courses' placement courses (spec 13.2, 13.3).
const order: Stage[] = div === 'ba' ? ['general', 'baskets', 'targets', 'rest', 'summary'] : ['general', 'rest', 'targets', 'summary']
const STEPS =
  div === 'ba'
    ? ['General settings', 'Course groups', 'Placement courses', 'Other confirmed', 'Summary']
    : ['General settings', STREAMS[div].sourcesTitle, 'Placement courses', 'Summary']
const stepOf = (s: Stage) => order.indexOf(s)
const isEdit = !!editId && !!getIntakeRule(editId)
// Shown in the stepper bar before "Step X of 5".
const modeLabel = isEdit ? `Editing intake rule #${editId}` : 'New intake rule'

// Arriving from a summary link (?step=targets&basket=…) opens straight on that step.
const queryStep = typeof route.query.step === 'string' && (order as string[]).includes(route.query.step) ? (route.query.step as Stage) : null
const stage = ref<Stage>(isEdit && queryStep ? queryStep : 'general')
const focusBasket = ref(typeof route.query.basket === 'string' ? route.query.basket : '')
const reachedIdx = ref(isEdit ? order.length - 1 : 0)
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
  // No baskets yet: the baskets step opens its "New course group" drawer by itself.
})

// --- validation per stage ---
// Reasons, forecasts and intakes are optional (only highlighted values); one intakeRule per desk per day.
function validGeneral() {
  return (
    !!d.district &&
    !!d.desk &&
    !!d.owner &&
    !!d.date &&
    !sameDayIntakeRule(d) &&
    d.anchors.every((a) => a.title && a.from && a.to)
  )
}
const basketsProblem = () =>
  !d.baskets.length
    ? 'Add at least one course group'
    : editingBaskets.value.length
      ? 'Save and close every open course group before moving to the next step'
      : ''
function validBaskets() {
  basketsError.value = basketsProblem()
  return !basketsError.value
}
const validTargets = () =>
  div === 'ba'
    ? d.baskets.every((b) => b.targets.every((t) => t.subTargets.every((s) => s.targetCode && hasNum(s.quantity))))
    : d.rest.every((t) => t.subTargets.every((s) => subValid(s, div)))
const validRest = () => d.rest.every((t) => (div === 'ba' ? restTargetValid(t) : sourceValid(t, div)))

function validStage(s: Stage) {
  if (s === 'general') return validGeneral()
  if (s === 'baskets') return !basketsProblem()
  if (s === 'targets') return validTargets()
  if (s === 'rest') return validRest()
  return true
}
// Anything still open for editing (a course group, a course, a placement course row) blocks moving on.
function validate(s: Stage) {
  showErrors.value = true
  if (s === 'baskets') validBaskets()
  return validStage(s) && openEditsCount() === 0
}
// The next-step button looks disabled while moving on is blocked; pressing it still shows why.
const canAdvance = computed(() => stage.value === 'summary' || (validStage(stage.value) && openEditsCount() === 0))

const errorText = computed(() => {
  if (!showErrors.value) return ''
  if (stage.value === 'general' && sameDayIntakeRule(d)) return 'This desk already has an intake rule on this date - choose another date'
  if (stage.value === 'general' && !validGeneral()) return 'Fill in all the required fields marked'
  if (stage.value === 'targets' && !validTargets()) return (div === 'ba' ? 'Choose a course and fill in "Places available" for every placement course' : 'Choose a course and fill in the quota for every placement course')
  if (stage.value === 'rest' && !validRest()) return 'Complete the required fields on every course before moving to the next step'
  if (stage.value !== 'summary' && validStage(stage.value) && openEditsCount() > 0)
    return 'Save and close everything you have open before moving to the next step'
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
  if (i <= 0) exit()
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

// Spec 13 (24.11): "Save" keeps what's been set so far without publishing — a new or draft
// intakeRule stays a draft; a published one keeps its changes aside until they're published.
// "Publish intake rule" (on the summary) publishes everything to the desk.
const wasPublished = isEdit && !getIntakeRule(editId)?.draft
const savedAt = ref('')
function save() {
  if (wasPublished) d.unpublishedChanges = true
  else d.draft = true
  d.id = saveIntakeRule(d)
  snapshot.value = JSON.stringify(d)
  savedAt.value = new Date().toTimeString().slice(0, 5)
}
function publish() {
  d.draft = false
  d.unpublishedChanges = false
  const id = saveIntakeRule(d)
  snapshot.value = JSON.stringify(d)
  leave(`/${id}`)
}

// --- Confirmations ---
// "Publish": publish, keep as a draft instead, or discard the changes (which asks once more).
// "Discard changes" and leaving with unsaved changes ask too.
type Dialog = null | 'publish' | 'discard' | 'leave'
const dialog = ref<Dialog>(null)
const exitTo = isEdit ? `/${editId}` : '/'
let pendingLeave: string | null = null
let allowLeave = false
function leave(to: string) {
  allowLeave = true
  router.push(to)
}
function finish() {
  dialog.value = 'publish'
}
function onPublishPick(v: string) {
  dialog.value = null
  if (v === 'publish') publish()
  else if (v === 'draft') {
    save()
    leave(exitTo)
  } else if (v === 'discard') dialog.value = 'discard'
}
// Discarding from the publish dialog leaves the wizard (back to the intakeRule as last saved / the
// list); from "Discard changes" it stays, back at the last saved state.
let discardThenLeave = false
function onDiscardPick(v: string) {
  dialog.value = null
  const thenLeave = discardThenLeave
  discardThenLeave = false
  if (v !== 'discard') return
  revert()
  if (thenLeave || (!isEdit && !savedAt.value)) leave(isEdit || savedAt.value ? exitTo : '/')
}
function onLeavePick(v: string) {
  const to = pendingLeave ?? exitTo
  dialog.value = null
  if (v === 'save') {
    save()
    leave(to)
  } else if (v === 'leave') {
    revert()
    leave(to)
  }
  pendingLeave = null
}
// "Back" (and any other way out, like the navbar) asks first when there are unsaved changes.
function exit() {
  if (!dirty.value) return leave(exitTo)
  pendingLeave = exitTo
  dialog.value = 'leave'
}
function discard() {
  if (dirty.value) dialog.value = 'discard'
}
// Refreshing or closing the tab with unsaved changes: the browser's own "leave site?" warning
// (browsers show their standard text, not ours).
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (!dirty.value || allowLeave) return
  e.preventDefault()
  e.returnValue = ''
}
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
onBeforeRouteLeave((to) => {
  if (allowLeave || !dirty.value) return true
  pendingLeave = to.fullPath
  dialog.value = 'leave'
  return false
})
</script>

<template>
  <div class="wizard">
    <!-- Top: what happens to the intakeRule (its save state, discarding, saving a draft), apart from
         moving between steps at the bottom, so publishing is never next to saving or discarding. -->
    <WizardStepper :steps="STEPS" :current="step" :reached="reachedIdx" :context="modeLabel" @go="goStep">
      <template #actions>
        <span v-if="dirty" class="saved unsaved"><span class="dot" aria-hidden="true" />Unsaved changes</span>
        <span v-else-if="savedAt" class="saved">
          <AppIcon name="check" :size="13" />
          {{ wasPublished ? 'Saved as a draft, not yet published' : 'Saved as a draft' }} · {{ savedAt }}
        </span>
        <!-- The status is information about the intakeRule; a thin line sets it apart from the buttons. -->
        <span v-if="dirty || savedAt" class="act-sep" aria-hidden="true" />
        <button
          type="button"
          class="discard"
          :class="{ off: !dirty }"
          :aria-disabled="!dirty"
          :data-hover-tip="dirty ? undefined : 'No changes to discard'"
          @click="dirty && discard()"
        >
          Discard changes
        </button>
        <button type="button" class="btn save" @click="save">
          <AppIcon name="save" :size="15" />
          Save draft
        </button>
      </template>
    </WizardStepper>

    <main class="dv-page">
      <button type="button" class="back-link" @click="exit">
        <AppIcon name="chevron-left" :size="18" />
        {{ isEdit ? 'Back to the intake rule' : 'Back to intake rules' }}
      </button>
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
        <IntakeRuleSummary :key="stageKey" :d="d" editable can-fix @edit-rest="stage = 'rest'" @edit-general="stage = 'general'" @fix="onFix" />
      </template>
    </main>

    <!-- Bottom: moving between steps only. Back on the left, forward at the far end; on the summary
         the forward button becomes publish, in the same place. -->
    <footer class="bar">
      <button type="button" class="btn btn-soft nav-btn" @click="back">
        <AppIcon name="chevron-left" :size="16" />
        {{ step === 0 ? 'Exit' : 'Previous step' }}
      </button>
      <p class="err">{{ errorText }}</p>
      <button
        type="button"
        class="btn btn-primary nav-btn"
        :class="{ blocked: !canAdvance }"
        :aria-disabled="!canAdvance"
        @click="next"
      >
        {{ stage === 'summary' ? (wasPublished ? 'Publish changes' : 'Publish intake rule') : 'Next step' }}
        <AppIcon v-if="stage !== 'summary'" name="chevron-right" :size="16" />
      </button>
    </footer>

    <ConfirmDialog
      v-if="dialog === 'publish'"
      :title="wasPublished ? 'Publish the changes' : 'Publish the intake rule'"
      :actions="[
        { value: 'discard', label: wasPublished ? 'Delete the changes' : 'Delete the intake rule', kind: 'link' },
        { value: 'draft', label: 'Save as a draft instead', kind: 'soft' },
        { value: 'publish', label: wasPublished ? 'Publish changes' : 'Publish', kind: 'primary' },
      ]"
      @pick="onPublishPick"
      @close="dialog = null"
    >
      <p v-if="wasPublished">Publish the changes to the desk? Once published, the desk's officers work from the new version.</p>
      <p v-else>Publish the intake rule to the desk? Once published, the desk's officers can see it.</p>
      <p class="muted">You can also save it as a draft and publish later.</p>
    </ConfirmDialog>

    <ConfirmDialog
      v-if="dialog === 'discard'"
      tone="danger"
      :title="!isEdit && !savedAt ? 'Delete the intake rule' : 'Delete the changes'"
      :actions="[
        { value: 'keep', label: 'Back to editing', kind: 'soft' },
        { value: 'discard', label: !isEdit && !savedAt ? 'Delete the intake rule' : 'Delete the changes', kind: 'danger' },
      ]"
      @pick="onDiscardPick"
      @close="dialog = null"
    >
      <p v-if="!isEdit && !savedAt">Delete the new intake rule? Everything you've entered will be deleted.</p>
      <p v-else>Delete the unsaved changes? The intake rule goes back to how it was last saved.</p>
      <p class="muted">This can't be undone.</p>
    </ConfirmDialog>

    <ConfirmDialog
      v-if="dialog === 'leave'"
      title="You have unsaved changes"
      :actions="[
        { value: 'leave', label: 'Leave without saving', kind: 'link' },
        { value: 'stay', label: 'Keep editing', kind: 'soft' },
        { value: 'save', label: 'Save draft and leave', kind: 'primary' },
      ]"
      @pick="onLeavePick"
      @close="(dialog = null), (pendingLeave = null)"
    >
      <p>Save your changes as a draft before you leave?</p>
      <p class="muted">Saving a draft doesn't publish the changes to the desk.</p>
    </ConfirmDialog>
  </div>
</template>

<style scoped>
/* Blocked: greyed like a disabled button, but still clickable to reveal what's missing. */
.btn-primary.blocked {
  background: #c9d3ec;
  color: #fff;
  box-shadow: none;
  cursor: not-allowed;
}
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
  gap: 16px;
  height: 72px;
  /* Lined up with the page content (1300px wide, 60px padding). */
  padding: 0 max(60px, calc((100% - 1300px) / 2 + 60px));
  /* Frosted glass: the page shows through, blurred, as it scrolls under the bar. */
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  box-shadow: 0 -1px 0 #eceef5, 0 -6px 16px rgba(7, 25, 56, 0.06);
}
/* Top actions: discarding as a quiet red text link (inactive with nothing to discard), saving a
   draft as an outlined button, beside the save state. */
.act-sep {
  width: 1px;
  height: 18px;
  margin-inline: 2px;
  background: var(--c-border);
}
/* Quiet until hovered: grey, red on hover (it still asks before discarding). */
.discard {
  height: 30px;
  padding: 0 12px;
  border-radius: 15px;
  font-size: 13px;
  font-weight: 500;
  color: var(--c-muted-2);
  transition: background 0.15s, color 0.15s;
}
.discard:hover:not(.off) {
  background: #ffe8eb;
  color: var(--c-danger);
}
.discard.off {
  color: var(--c-muted);
  cursor: default;
}
.save {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 14px;
  border: 1px solid var(--c-primary);
  border-radius: 15px;
  background: #fff;
  font-size: 13px;
  font-weight: 600;
  color: var(--c-primary);
}
.save:hover {
  background: var(--c-primary-soft);
}
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-bottom: 14px;
  padding: 0;
  font-size: 13px;
  color: var(--c-primary);
}
.saved {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--c-muted-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.saved.unsaved {
  color: #b07a00;
}
.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #fab219;
}
.err {
  flex: 1;
  text-align: end;
  font-size: 13px;
  color: var(--c-danger);
}
.nav-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 128px;
  justify-content: center;
}
</style>
