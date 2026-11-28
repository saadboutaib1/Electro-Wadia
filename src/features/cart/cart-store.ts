import { createPersistedStore } from '@/lib/store'
import type { LocalizedText, Product } from '@/types/domain'
import { effectivePrice } from '@/lib/pricing'

/**
 * Shopping cart persisted in localStorage. Each line keeps a small display
 * snapshot (instant rendering, offline), but prices and stock are always
 * re-validated against fresh product data before checkout — and the server
 * recomputes everything when the order is saved.
 */
export interface CartLine {
  productId: string
  quantity: number
  snapshot: { slug: string; name: LocalizedText; price: number | null; imageUrl: string | null; sku: string }
  addedAt: number
}

export interface CartState {
  lines: CartLine[]
}

const MAX_LINES = 30

function validate(raw: unknown): CartState | null {
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as CartState).lines)) return null
  const lines = (raw as CartState).lines.filter(
    (l) =>
      l &&
      typeof l.productId === 'string' &&
      Number.isInteger(l.quantity) &&
      l.quantity > 0 &&
      l.snapshot &&
      typeof l.snapshot.name?.fr === 'string',
  )
  return { lines: lines.slice(0, MAX_LINES) }
}

export const cartStore = createPersistedStore<CartState>('ew-cart', { lines: [] }, validate)

export const cart = {
  add(product: Product, quantity: number, maxQty: number) {
    cartStore.set((s) => {
      const existing = s.lines.find((l) => l.productId === product.id)
      const snapshot = {
        slug: product.slug,
        name: product.name,
        price: effectivePrice(product),
        imageUrl: product.images[0]?.url ?? null,
        sku: product.sku,
      }
      if (existing) {
        return {
          lines: s.lines.map((l) =>
            l.productId === product.id
              ? { ...l, snapshot, quantity: Math.min(maxQty, l.quantity + quantity) }
              : l,
          ),
        }
      }
      if (s.lines.length >= MAX_LINES) return s
      return {
        lines: [
          ...s.lines,
          { productId: product.id, quantity: Math.min(maxQty, quantity), snapshot, addedAt: Date.now() },
        ],
      }
    })
  },
  setQuantity(productId: string, quantity: number) {
    cartStore.set((s) => ({
      lines:
        quantity <= 0
          ? s.lines.filter((l) => l.productId !== productId)
          : s.lines.map((l) => (l.productId === productId ? { ...l, quantity } : l)),
    }))
  },
  remove(productId: string) {
    cartStore.set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) }))
  },
  /** Refresh snapshots and clamp quantities from fresh product data. Returns true if something changed. */
  reconcile(products: Product[], perItemCap: number, maxFor: (p: Product, cap: number) => number): boolean {
    let changed = false
    const lines = cartStore.get().lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)
      if (!p) return l
      const max = maxFor(p, perItemCap)
      const price = effectivePrice(p)
      const quantity = max > 0 ? Math.min(l.quantity, max) : l.quantity
      if (quantity === l.quantity && price === l.snapshot.price) return l
      changed = true
      return {
        ...l,
        quantity,
        snapshot: { ...l.snapshot, price, name: p.name, imageUrl: p.images[0]?.url ?? null },
      }
    })
    if (changed) cartStore.set({ lines })
    return changed
  },
  clear() {
    cartStore.set({ lines: [] })
  },
}

export const useCartLines = () => cartStore.use((s) => s.lines)
export const useCartCount = () => cartStore.use((s) => s.lines.reduce((n, l) => n + l.quantity, 0))
