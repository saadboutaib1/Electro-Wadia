import { useSyncExternalStore } from 'react'

/** Non-persisted UI state shared across the layout (cart drawer, mobile menu). */
interface UiState {
  cartOpen: boolean
  menuOpen: boolean
}

let state: UiState = { cartOpen: false, menuOpen: false }
const listeners = new Set<() => void>()

export const ui = {
  set(patch: Partial<UiState>) {
    state = { ...state, ...patch }
    listeners.forEach((l) => l())
  },
  openCart: () => ui.set({ cartOpen: true, menuOpen: false }),
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useUi<T>(selector: (s: UiState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => selector(state),
    () => selector(state),
  )
}
