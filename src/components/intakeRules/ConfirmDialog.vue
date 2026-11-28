<script setup lang="ts">
// A confirmation dialog with any set of choices (publish / keep as draft / discard, leave without
// saving, …). Each action emits its `value`; Esc, the ✕ and the backdrop close without choosing.
import AppIcon from '@/components/AppIcon.vue'

export interface DialogAction {
  value: string
  label: string
  kind?: 'primary' | 'soft' | 'danger' | 'link'
}
defineProps<{ title: string; tone?: 'info' | 'danger'; actions: DialogAction[] }>()
const emit = defineEmits<{ pick: [value: string]; close: [] }>()
</script>

<template>
  <div class="dv-overlay" @click.self="emit('close')" @keydown.esc="emit('close')">
    <div class="dv-modal box" role="alertdialog" aria-modal="true" aria-labelledby="cd-title">
      <header class="dv-modal-head">
        <span class="ico" :class="tone ?? 'info'"><AppIcon :name="tone === 'danger' ? 'close' : 'info'" :size="18" /></span>
        <h2 id="cd-title">{{ title }}</h2>
        <button class="close" aria-label="Close" @click="emit('close')">
          <AppIcon name="close" :size="20" />
        </button>
      </header>
      <div class="body"><slot /></div>
      <footer class="foot">
        <button
          v-for="a in actions"
          :key="a.value"
          type="button"
          class="btn"
          :class="{
            'btn-primary': a.kind === 'primary',
            'btn-soft': !a.kind || a.kind === 'soft',
            'dv-btn-danger': a.kind === 'danger',
            'dv-link': a.kind === 'link',
          }"
          @click="emit('pick', a.value)"
        >
          {{ a.label }}
        </button>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.box {
  width: 480px;
}
.ico {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--c-primary-soft);
  color: var(--c-primary);
}
.ico.danger {
  background: #ffe8eb;
  color: var(--c-danger);
}
.body {
  padding: 18px 20px 6px;
  font-size: 15px;
  line-height: 1.6;
  color: var(--c-text);
}
.body :deep(p + p) {
  margin-top: 8px;
}
.body :deep(.muted) {
  font-size: 13px;
  color: var(--c-muted-2);
}
.foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
  padding: 16px 20px 18px;
}
.foot .dv-link {
  margin-inline-end: auto;
}
</style>
