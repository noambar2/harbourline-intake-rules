<script setup lang="ts">
// A basket on the summary / detail page (design "List with level labels"): a white card whose header
// row carries a "Group N" label; when open, its main targets follow as indented rows.
// Which baskets and targets are open is decided by the parent.
import AppIcon from '@/components/AppIcon.vue'
import NoteLine from './NoteLine.vue'
import SummaryTargetRow from './SummaryTargetRow.vue'
import { computed } from 'vue'
import { basketStats, type Basket, type LiveRow } from '@/data/intakeRules'

const props = defineProps<{
  basket: Basket
  index: number
  open: boolean
  // (Every open basket is highlighted, also after "open all"; kept for the parent's binding.)
  focused?: boolean
  openTargets: string[]
  canFix?: boolean
  quotas?: Record<string, number>
  // The day's numbers (today's and past intake rules): with them, the basket shows its arrivals.
  live?: Record<string, LiveRow>
  // A regular officer: the basket's name and note, no numbers.
  regular?: boolean
}>()
const emit = defineEmits<{ toggle: []; toggleTarget: [id: string]; fix: [] }>()
const st = computed(() => basketStats(props.basket))
const lv = computed(() => (props.regular ? undefined : props.live?.[props.basket.id]))
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0)
// On the day: the basket's progress cells — arrived out of its stabilized against the arrival
// forecast, transferred against the transfer forecast, interviewed out of those who arrived.
const progress = computed(() => {
  const l = lv.value
  if (!l) return []
  const arrPct = Number(props.basket.arrivalPct) || 0
  const evPct = Number(props.basket.transferPct) || 0
  return [
    {
      label: 'Arrived',
      fig: `${l.arrived}`,
      of: `${st.value.stabilized}`,
      fill: pct(l.arrived, st.value.stabilized),
      tick: arrPct,
      exp: `${arrPct}%`,
      ahead: pct(l.arrived, st.value.stabilized) >= arrPct,
      tip: `${l.arrived} arrived out of ${st.value.stabilized} confirmed · exp. uptake ${arrPct}%`,
    },
    {
      label: 'Transferred',
      fig: `${l.transferred}`,
      of: '',
      fill: pct(l.transferred, l.arrived),
      tick: evPct,
      exp: `${evPct}%`,
      ahead: false,
      tip: `${l.transferred} transferred out of ${l.arrived} who arrived (${pct(l.transferred, l.arrived)}%) · exp. transfer ${evPct}%`,
    },
    {
      label: 'Interviewed',
      fig: `${l.interviewed}`,
      of: '',
      fill: pct(l.interviewed, l.arrived),
      tick: null,
      exp: '',
      ahead: false,
      tip: `${l.interviewed} interviewed out of ${l.arrived} who arrived (${pct(l.interviewed, l.arrived)}%)`,
    },
  ].map((m) => ({ ...m, fill: Math.min(100, m.fill), tick: m.tick == null ? null : Math.min(100, m.tick) }))
})
</script>

<template>
  <section class="sb" :class="{ open, focused: open }" :data-basket="basket.id">
    <!-- "Group N" as a tag on the card's top edge (like "Today" on today's intake rule card) -->
    <span class="level">Group {{ index + 1 }}</span>
    <div
      class="head sum-grid"
      :class="{ live: !!lv, basket: !!lv, regular }"
      role="button"
      tabindex="0"
      :aria-expanded="open"
      @click="emit('toggle')"
      @keydown.enter.self="emit('toggle')"
    >
      <div class="name">
        <div class="title-line">
          <h2>{{ basket.name }}</h2>
          <span class="count-tag">{{ st.targets }} main {{ st.targets === 1 ? 'course' : 'courses' }}</span>
        </div>
        <NoteLine v-if="basket.notes" :text="basket.notes" @click.stop />
      </div>
      <template v-if="!regular">
        <dl class="sum-stat"><dt>Places</dt><dd>{{ st.plans }}</dd></dl>
        <template v-if="!lv">
          <dl class="sum-stat"><dt>Exp. uptake</dt><dd>{{ st.arrival }}<span class="pct">{{ basket.arrivalPct ?? 0 }}%</span></dd></dl>
          <dl class="sum-stat"><dt>Exp. transfer</dt><dd>{{ st.transfer }}<span class="pct">{{ basket.transferPct ?? 0 }}%</span></dd></dl>
        </template>
        <!-- On the day (today's and past intake rules): progress cells, like the target rows -->
        <template v-if="lv">
          <dl v-for="m in progress" :key="m.label" class="sum-stat prog" :data-hover-tip="m.tip">
            <dt>{{ m.label }}</dt>
            <dd>
              <span class="prog-fig"
                ><b>{{ m.fig }}</b><template v-if="m.of"> / {{ m.of }} <span class="prog-pct">({{ m.fill }}%)</span></template></span
              >
              <span v-if="m.exp" class="prog-exp">Exp. {{ m.exp }}</span>
            </dd>
            <span class="prog-bar" :class="{ ahead: m.ahead }">
              <span class="prog-fill" :style="{ width: `${m.fill}%` }" />
              <span v-if="m.tick != null" class="prog-tick" :style="{ insetInlineStart: `${m.tick}%` }" />
            </span>
          </dl>
        </template>
        <dl v-else class="sum-stat"><dt>Total confirmed</dt><dd>{{ st.stabilized }}</dd></dl>
      </template>
      <AppIcon :name="open ? 'chevron-up' : 'chevron-down'" :size="22" class="sum-chev" />
    </div>

    <p v-if="open && basket.targets.length" class="sub-title">Main courses</p>
    <div v-if="open" class="body">
      <SummaryTargetRow
        v-for="t in basket.targets"
        :key="t.id"
        :target="t"
        :open="openTargets.includes(t.id)"
        :quotas="quotas"
        :live="live"
        :regular="regular"
        :basket="basket"
        :fix-label="canFix ? 'Go to the Placement courses step' : undefined"
        @toggle="emit('toggleTarget', t.id)"
        @fix="emit('fix')"
      />
      <p v-if="!basket.targets.length" class="empty">No courses set up for this group</p>
    </div>
  </section>
</template>

<style scoped>
.sb {
  position: relative;
  margin-top: 6px;
  background: #fff;
  border: 1px solid var(--c-border-2);
  border-radius: 10px;
  transition: background 0.15s, border-color 0.15s;
}
/* A plain white card; the basket the reader opened (focused) turns light blue with a soft blue
   frame, like an expanded section. Its targets sit inside in white cards. */
.sb.focused {
  background: #eef3fe;
  border-color: #9db8f2;
  box-shadow: 0 0 0 1px #9db8f2;
}
.head {
  padding-block: 16px 14px;
  border-radius: 9px;
  cursor: pointer;
  outline: none;
}
.sb:not(.focused) .head:hover {
  background: #f8faff;
}
.head:focus-visible {
  box-shadow: inset 0 0 0 2px var(--c-primary);
}
.sb.focused .head :deep(.prog-bar) {
  background: #fff;
}
.sb.focused .head :deep(.sum-stat) {
  border-inline-start-color: #d3def7;
}
.head :deep(.note-line) {
  color: var(--c-muted-2);
}
/* The targets inside line up with the header's columns: the container's 14px margin and 1px frame
   come off the chevron's column (32 → 20px), so the rows keep room on the end side. */
.body :deep(.sum-grid) {
  --chev-w: 20px;
  padding-inline: 14px 15px;
}
/* "Main courses" once, above the white container. */
.sub-title {
  margin: -4px 16px 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--c-muted-2);
}
/* Each target its own white card, apart from the next (see SummaryTargetRow). */
.body {
  margin: 0 14px 14px;
}
/* The basket's name takes the label's column too (the label is now a tag on the edge). */
.head .name {
  grid-column: 1 / 3;
}
.level {
  position: absolute;
  z-index: 1;
  top: -10px;
  inset-inline-start: 18px;
  padding: 1px 10px;
  border-radius: 10px;
  background: var(--c-primary);
  font-size: 12px;
  font-weight: 700;
  color: #fff;
}
.title-line {
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 100%;
  min-width: 0;
}
.name {
  min-width: 0;
  padding-inline-end: 16px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}
h2 {
  max-width: 100%;
  margin: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.3px;
  color: var(--c-brand);
}
.empty {
  margin: 0;
  padding: 14px 18px;
  padding-inline-start: 114px;
  font-size: 13px;
  color: var(--c-muted-2);
}
</style>
