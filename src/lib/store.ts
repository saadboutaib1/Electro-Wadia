import { useSyncExternalStore } from 'react'

/**
 * Tiny persisted store (localStorage + cross-tab sync) built on
 * `useSyncExternalStore`. Used for cart, favorites and comparison —
 * avoids pulling in a state management dependency.
 */
export interface PersistedStore<T> {
  get(): T
  set(next: T | ((prev: T) => T)): void
  subscribe(listener: () => void): () => void
  use<S>(selector: (state: T) => S): S
}

export function createPersistedStore<T>(
  key: string,
  initial: T,
  validate: (raw: unknown) => T | null,
): PersistedStore<T> {
  const listeners = new Set<() => void>()

  const read = (): T => {
    if (typeof window === 'undefined') return initial
    try {
      const raw = window.localStorage.getItem(key)
      if (!raw) return initial
      return validate(JSON.parse(raw)) ?? initial
    } catch {
      return initial
    }
  }

  let state = read()

  const emit = () => listeners.forEach((l) => l())

  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        state = read()
        emit()
      }
    })
  }

  const store: PersistedStore<T> = {
    get: () => state,
    set(next) {
      state = typeof next === 'function' ? (next as (p: T) => T)(state) : next
      try {
        window.localStorage.setItem(key, JSON.stringify(state))
      } catch {
        /* storage full or disabled: keep in-memory state */
      }
      emit()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    use(selector) {
      return useSyncExternalStore(
        store.subscribe,
        () => selector(state),
        () => selector(initial),
      )
    },
  }
  return store
}
