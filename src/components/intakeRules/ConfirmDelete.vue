<script setup lang="ts">
// Confirms deleting a intakeRule (today's or a future one). Deleting today's intakeRule takes its
// guidance away from the desk's officers, so the dialog says so.
import AppIcon from '@/components/AppIcon.vue'
import DvIcon from './DvIcon.vue'
import { TODAY, fmtDate, type IntakeRule } from '@/data/intakeRules'

defineProps<{ d: IntakeRule }>()
const emit = defineEmits<{ confirm: []; close: [] }>()
</script>

<template>
  <div class="dv-overlay" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="dv-modal box" role="alertdialog" aria-modal="true" aria-labelledby="del-title">
      <header class="dv-modal-head">
        <span class="ico"><DvIcon name="trash" :size="18" /></span>
        <h2 id="del-title">Delete intake rule</h2>
        <button class="close" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="20" />
        </button>
      </header>
      <div class="body">
        <p>
          Delete the intake rule <b>{{ d.name || `#${d.id}` }}</b> for {{ fmtDate(d.date) }}?
        </p>
        <p v-if="d.date === TODAY && !d.draft" class="warn">
          <AppIcon name="info" :size="16" />
          This is today's active intake rule. Once it's deleted, the desk's officers will see "No intake rule set for today".
        </p>
        <p class="muted">This can't be undone.</p>
      </div>
      <footer class="foot">
        <button type="button" class="btn btn-soft" @click="emit('close')">Cancel</button>
        <button type="button" class="btn dv-btn-danger" @click="emit('confirm')">
          <DvIcon name="trash" :size="14" />
          Delete
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.box {
  width: 460px;
}
.ico {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(255, 56, 60, 0.14);
  color: #ff383c;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 20px;
  font-size: 14px;
  line-height: 1.6;
}
.warn {
  display: flex;
  gap: 6px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #fff3c7;
  color: #8a6100;
}
.warn :deep(svg) {
  flex-shrink: 0;
  margin-top: 3px;
}
.muted {
  font-size: 13px;
  color: var(--c-muted);
}
.foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid var(--c-divider);
}
</style>
