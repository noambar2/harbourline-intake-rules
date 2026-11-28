<script setup lang="ts">
// Grey "Admissions desk ... | Lead ... | date" line shown next to step titles.
import { fmtDate, type Directive } from '@/data/directives'

defineProps<{ d: Directive }>()
</script>

<template>
  <div class="dv-meta">
    <span>{{ d.station || 'No desk' }}</span>
    <span>Lead {{ d.owner || '-' }}</span>
    <span>{{ d.date ? fmtDate(d.date, '/') : '-' }}</span>
  </div>
</template>
