import { ref, watch } from 'vue'

// Who is looking at the intake rule screens (the mockup has no login): the desk's
// lead (manages intake rules, sees the day's numbers) or a regular officer (reads today's only).
export type Viewer = 'responsible' | 'regular'
export const viewerLabels: Record<Viewer, string> = { responsible: 'Desk lead', regular: 'Officer' }

function load(): Viewer {
  try {
    if (localStorage.getItem('viewer') === 'regular') return 'regular'
  } catch {}
  return 'responsible'
}

export const viewer = ref<Viewer>(load())

watch(viewer, (v) => {
  try {
    localStorage.setItem('viewer', v)
  } catch {}
})
