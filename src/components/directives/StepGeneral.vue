<script setup lang="ts">
// Wizard step 1 — "General settings": desk & lead, placement data, key dates.
import { ref } from 'vue'
import SearchSelect from './SearchSelect.vue'
import MultiSelect from './MultiSelect.vue'
import DateInput from './DateInput.vue'
import AnchorDatesEditor from './AnchorDatesEditor.vue'
import GuidelinesEditor from './GuidelinesEditor.vue'
import AppIcon from '@/components/AppIcon.vue'
import TabOrderGrid from './TabOrderGrid.vue'
import {
  cohortOptions,
  districts,
  forecastOptions,
  owners,
  reasonOptions,
  stations,
  type Directive,
} from '@/data/directives'

defineProps<{ d: Directive; showErrors?: boolean }>()
const tabsOpen = ref(false)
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
        <div class="dv-field">
          <span class="dv-label"><span class="req">Faculty</span></span>
          <SearchSelect v-model="d.district" :options="districts" :invalid="showErrors && !d.district" />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Admissions desk</span></span>
          <SearchSelect v-model="d.station" :options="stations" :invalid="showErrors && !d.station" />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Desk lead</span></span>
          <SearchSelect v-model="d.owner" :options="owners" :invalid="showErrors && !d.owner" />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Date</span></span>
          <DateInput v-model="d.date" :invalid="showErrors && !d.date" />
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
      <div class="dv-section-head">
        <h3>Placement data</h3>
        <small>The applicants this intake rule applies to</small>
      </div>
      <div class="grid3">
        <div class="dv-field">
          <span class="dv-label"><span class="req">Reasons</span></span>
          <MultiSelect
            v-model="d.reasons"
            :options="reasonOptions"
            placeholder="Start typing to search reasons..."
            :invalid="showErrors && !d.reasons.length"
          />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Forecasts</span></span>
          <MultiSelect
            v-model="d.forecasts"
            :options="forecastOptions"
            placeholder="Start typing to search forecasts..."
            :invalid="showErrors && !d.forecasts.length"
          />
        </div>
        <div class="dv-field">
          <span class="dv-label"><span class="req">Intakes</span></span>
          <MultiSelect
            v-model="d.cohorts"
            :options="cohortOptions"
            placeholder="Start typing to search intakes..."
            :invalid="showErrors && !d.cohorts.length"
          />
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
.step {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-height: 734px;
}
/* A divider between the groups: name / desk / lead with the tab order, placement data,
   key dates, and notes. */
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
