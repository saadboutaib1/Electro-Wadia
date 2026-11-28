import { createPersistedStore } from '@/lib/store'

/** Favorites and comparison lists — product ids persisted locally (guests). */

const idList = (max: number) => (raw: unknown) =>
  Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string').slice(0, max) : null

export const MAX_FAVORITES = 100
export const MAX_COMPARE = 4

export const favoritesStore = createPersistedStore<string[]>('ew-favorites', [], idList(MAX_FAVORITES))
export const compareStore = createPersistedStore<string[]>('ew-compare', [], idList(MAX_COMPARE))

export const favorites = {
  toggle(id: string): boolean {
    let added = false
    favoritesStore.set((list) => {
      added = !list.includes(id)
      return added ? [id, ...list].slice(0, MAX_FAVORITES) : list.filter((x) => x !== id)
    })
    return added
  },
  clear: () => favoritesStore.set([]),
}

export const compare = {
  /** Returns 'added' | 'removed' | 'full'. */
  toggle(id: string): 'added' | 'removed' | 'full' {
    const list = compareStore.get()
    if (list.includes(id)) {
      compareStore.set(list.filter((x) => x !== id))
      return 'removed'
    }
    if (list.length >= MAX_COMPARE) return 'full'
    compareStore.set([...list, id])
    return 'added'
  },
  remove: (id: string) => compareStore.set((l) => l.filter((x) => x !== id)),
  clear: () => compareStore.set([]),
}

export const useFavoriteIds = () => favoritesStore.use((s) => s)
export const useIsFavorite = (id: string) => favoritesStore.use((s) => s.includes(id))
export const useCompareIds = () => compareStore.use((s) => s)
export const useIsCompared = (id: string) => compareStore.use((s) => s.includes(id))
