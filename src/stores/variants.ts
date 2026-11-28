import { ref } from 'vue'

// "Templates" (24.11, first called variants): a named set of highlighted reasons / forecasts / intakes, saved per desk and
// loaded into the next intakeRules. The mockup keeps them in this browser (two examples to start).
export interface Variant {
  id: string
  name: string
  reasons: string[]
  forecasts: string[]
  cohorts: string[]
}

const KEY = (desk: string) => `variants:${desk}`
const examples = (): Variant[] => [
  { id: 'v-ex1', name: 'Standard interview day', reasons: ['Admissions interview'], forecasts: ['Likely to accept'], cohorts: [] },
  { id: 'v-ex2', name: 'Quota round', reasons: ['Admissions interview', 'Quota freeze'], forecasts: ['Declined preference', 'Undecided'], cohorts: [] },
]

export function loadVariants(desk: string): Variant[] {
  try {
    const raw = localStorage.getItem(KEY(desk))
    if (raw) return JSON.parse(raw) as Variant[]
  } catch {
    /* not available */
  }
  return examples()
}
export function storeVariants(desk: string, list: Variant[]) {
  try {
    localStorage.setItem(KEY(desk), JSON.stringify(list))
  } catch {
    /* not kept */
  }
}
export const variantsVersion = ref(0)
