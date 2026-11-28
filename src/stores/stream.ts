import { ref, watch } from 'vue'
import type { Stream } from '@/data/intakeRules'

// The mockup has no login, so the viewer picks which study stream to see the intake rule screens as.
function load(): Stream {
  try {
    const saved = localStorage.getItem('stream')
    if (saved === 'grad' || saved === 'prep') return saved
  } catch {}
  return 'ba'
}

export const stream = ref<Stream>(load())

watch(stream, (d) => {
  try {
    localStorage.setItem('stream', d)
  } catch {}
})
