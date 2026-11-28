<script setup lang="ts">
// The fields of one main course, in the side drawer: a course group's main course, an "Other confirmed"
// course, or (grad / prep) a source / predicted target with that stream's fields (spec 13.2).
// It edits the copy it's given; the parent validates and saves.
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import SearchSelect from './SearchSelect.vue'
import PctInput from './PctInput.vue'
import { STREAMS, findTarget, hasNum, placementTypes, targetCatalog, targetLabel, type Stream, type MainTarget } from '@/data/intakeRules'

const props = defineProps<{
  target: MainTarget
  stream?: Stream
  showErrors?: boolean
  /** The course is already in another course group / in Other confirmed. */
  conflict?: string
  /** Transfer target is required ("Other confirmed" in undergraduate). */
  transferRequired?: boolean
}>()
const div = computed<Stream>(() => props.stream ?? 'ba')
const targetOptions = targetCatalog.map((t) => ({ value: t.code, label: targetLabel(t) }))
const info = computed(() => findTarget(props.target.targetCode))
// grad: expected arrivals / interviews are a percentage of the course's confirmed enrolments.
const fromPct = (pct: number | null | undefined) => Math.round(((info.value?.stabilized ?? 0) * (Number(pct) || 0)) / 100)
const missing = (v: unknown) => !!props.showErrors && (typeof v === 'string' ? !v.trim() : !hasNum(v as number | null))
</script>

<template>
  <section class="dr-sec">
    <div class="dv-field">
      <span class="dv-label"><span class="req">Course</span></span>
      <SearchSelect
        v-model="target.targetCode"
        :options="targetOptions"
        placeholder="Start typing a course name or code..."
        :invalid="(showErrors && !target.targetCode) || !!conflict"
      />
      <span v-if="conflict" class="conflict">{{ conflict }}</span>
      <small v-else-if="info" class="hint">Faculty: {{ info.profession }} · {{ info.professionCode }}</small>
    </div>
    <div class="two">
      <div class="dv-field">
        <span class="dv-label">{{ STREAMS[div].stabWord }}</span>
        <span class="dv-input readonly ro">{{ info?.stabilized ?? 0 }}</span>
      </div>
      <label v-if="div === 'grad'" class="dv-field">
        <span class="dv-label"><span class="req">Places</span></span>
        <input
          v-model.number="target.plans"
          type="number"
          min="0"
          class="dv-input"
          placeholder="0"
          :class="{ invalid: missing(target.plans) }"
        />
      </label>
    </div>
  </section>

  <!-- grad: forecasts as a percentage of the course's confirmed enrolments, with the number beside it. -->
  <section v-if="div === 'grad'" class="dr-sec">
    <h3>Forecast</h3>
    <div class="two">
      <div class="dv-field">
        <span class="dv-label" data-hover-tip="Percentage of the course's confirmed enrolments">Exp. uptake</span>
        <div class="pct-pair">
          <PctInput v-model="target.arrivalPct" />
          <span class="dv-input readonly ro">{{ fromPct(target.arrivalPct) }}</span>
        </div>
      </div>
      <div class="dv-field">
        <span class="dv-label" data-hover-tip="Percentage of the course's confirmed enrolments">Exp. interviews</span>
        <div class="pct-pair">
          <PctInput v-model="target.interviewPct" />
          <span class="dv-input readonly ro">{{ fromPct(target.interviewPct) }}</span>
        </div>
      </div>
    </div>
  </section>

  <section class="dr-sec">
    <div class="two">
      <label v-if="div !== 'prep'" class="dv-field">
        <span class="dv-label">
          <span class="req">Placement type</span>
          <AppIcon v-if="div === 'grad'" name="info" :size="13" class="lbl-info" data-hover-tip="Applicant group" />
        </span>
        <select
          v-model="target.placementType"
          class="dv-input"
          :class="{ placeholder: !target.placementType, invalid: showErrors && !target.placementType }"
        >
          <option value="" disabled>Click to choose</option>
          <option v-for="p in placementTypes" :key="p" :value="p">{{ p }}</option>
        </select>
      </label>
      <label class="dv-field">
        <span class="dv-label"><span :class="{ req: transferRequired }">Transfer target</span></span>
        <input
          v-model="target.transferTarget"
          class="dv-input"
          :class="{ invalid: transferRequired && missing(target.transferTarget) }"
          placeholder="Free text"
        />
      </label>
    </div>
    <label class="dv-field">
      <span class="dv-label">Notes</span>
      <textarea v-model="target.notes" class="dv-input" rows="3" placeholder="Free text" />
    </label>
  </section>
</template>

<style scoped>
.lbl-info {
  margin-inline-start: 4px;
  color: var(--c-muted);
  vertical-align: -2px;
}
</style>
