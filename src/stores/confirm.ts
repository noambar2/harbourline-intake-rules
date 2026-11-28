// One confirmation for every delete in the app: `confirmDelete('Delete …?')` opens a small
// popover by the button that was pressed (ConfirmHost, in App) and resolves true on "Delete",
// false on "Cancel" / Esc / a click outside.
import { reactive } from 'vue'

interface Pending {
  title: string
  /** The pressed button's box, in viewport pixels. */
  anchor: DOMRect | null
  resolve: (ok: boolean) => void
}
export const confirmState = reactive<{ pending: Pending | null }>({ pending: null })

// The button the user last pressed: the popover opens next to it.
let lastButton: Element | null = null
if (typeof document !== 'undefined')
  document.addEventListener(
    'pointerdown',
    (e) => {
      const el = (e.target as Element | null)?.closest('button, [role="button"], a')
      if (el && !el.closest('.confirm-pop')) lastButton = el
    },
    true,
  )

export function confirmDelete(title: string): Promise<boolean> {
  confirmState.pending?.resolve(false)
  const anchor = lastButton && lastButton.isConnected ? lastButton.getBoundingClientRect() : null
  return new Promise((resolve) => {
    confirmState.pending = { title, anchor, resolve }
  })
}
export function answer(ok: boolean) {
  const p = confirmState.pending
  confirmState.pending = null
  p?.resolve(ok)
}
