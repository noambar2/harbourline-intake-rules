<script setup lang="ts">
// Grey "Admissions desk ... | Lead ... | date" line shown next to step titles.
import { fmtDate, type IntakeRule } from '@/data/intakeRules'

defineProps<{ d: IntakeRule }>()
</script>

<template>
  <div class="dv-meta">
    <span>{{ d.desk || 'No desk' }}</span>
    <span>Lead {{ d.owner || '-' }}</span>
    <span>{{ d.date ? fmtDate(d.date, '/') : '-' }}</span>
  </div>
</template>
