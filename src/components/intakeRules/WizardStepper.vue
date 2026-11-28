<script setup lang="ts">
// Top progress of the create-intake-rule wizard: "Step 2 of 5" over one bar segment per step, each
// with its step name underneath. Done steps show a check; steps already reached are clickable.
import AppIcon from '@/components/AppIcon.vue'

const props = defineProps<{ steps: string[]; current: number; reached: number; context?: string }>()
const emit = defineEmits<{ go: [index: number] }>()

function go(i: number) {
  if (i <= props.reached && i !== props.current) emit('go', i)
}
</script>

<template>
  <nav class="stepper-band" aria-label="Intake rule wizard steps">
    <div class="inner">
      <div class="count">
        <span v-if="context" class="context">{{ context }}</span>
        <span v-if="context" class="sep" aria-hidden="true">·</span>
        Step {{ current + 1 }} of {{ steps.length }}
        <!-- Actions on the intake rule as a whole (save / discard), at the far end of this line. -->
        <div v-if="$slots.actions" class="actions"><slot name="actions" /></div>
      </div>
      <ol class="steps" :style="{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }">
        <li
          v-for="(s, i) in steps"
          :key="s"
          :class="{ done: i < current, current: i === current, reachable: i <= reached && i !== current }"
        >
          <button
            type="button"
            class="step"
            :disabled="i > reached || i === current"
            :aria-current="i === current ? 'step' : undefined"
            @click="go(i)"
          >
            <span class="bar" aria-hidden="true" />
            <span class="label">
              <AppIcon v-if="i < current" name="check" :size="14" class="check" />
              {{ s }}
            </span>
          </button>
        </li>
      </ol>
    </div>
  </nav>
</template>

<style scoped>
/* Stays pinned under the navbar (56px) while the step scrolls, like the navbar itself. */
.stepper-band {
  position: sticky;
  top: 56px;
  z-index: 15;
  /* Same frosted glass as the wizard's bottom bar: the page shows through, blurred. */
  background: rgba(255, 255, 255, 0.72);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  box-shadow: 0 1px 0 #eceef5, 0 6px 16px rgba(7, 25, 56, 0.06);
}
.inner {
  max-width: 1300px;
  margin: 0 auto;
  padding: 10px 60px 12px;
}
.count {
  display: flex;
  align-items: center;
  gap: 6px;
  /* Room between this line (and its actions) and the step bars. */
  margin: 0 0 14px;
  font-size: 12px;
  color: var(--c-muted);
}
.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-inline-start: auto;
}
.context {
  font-weight: 600;
  color: var(--c-primary);
}
.sep {
  color: var(--c-border);
}
.steps {
  list-style: none;
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
}
.step {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  width: 100%;
  text-align: start;
  cursor: default;
}
.reachable .step {
  cursor: pointer;
}
.step:disabled {
  color: inherit;
}
.bar {
  height: 4px;
  border-radius: 2px;
  background: var(--c-step-idle);
  transition: background 0.15s;
}
.done .bar,
.current .bar {
  background: var(--c-primary);
}
.reachable .step:hover .bar {
  background: #3d6fff;
}
.label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--c-muted-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.check {
  flex-shrink: 0;
  color: var(--c-primary);
}
.done .label {
  color: var(--c-text);
}
.current .label {
  font-weight: 700;
  color: var(--c-primary);
}
.reachable .step:hover .label {
  color: var(--c-primary);
}
.step:not(:disabled):focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 3px;
  border-radius: 2px;
}
</style>
