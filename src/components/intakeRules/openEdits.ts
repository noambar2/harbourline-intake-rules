// Open edits in the intakeRule wizard. Every editor that is open and not yet saved (a basket, a
// single main program, an "Other confirmed" program, a placement program row) registers here, so the
// wizard can refuse to move to the next step while anything is still open (spec 13, transitions).
import { onBeforeUnmount, reactive, watch, type Ref } from 'vue'

const open = reactive(new Set<symbol>())

export const openEditsCount = () => open.size

/** Registers while `isOpen` is true, and always on unmount (moving steps closes the editors). */
export function useOpenEdit(isOpen: Ref<boolean> | (() => boolean)) {
  const key = Symbol('edit')
  watch(
    isOpen,
    (v) => {
      if (v) open.add(key)
      else open.delete(key)
    },
    { immediate: true },
  )
  onBeforeUnmount(() => open.delete(key))
}
