import type { OrderReceipt } from '@/types/domain'

/**
 * The confirmation page reads the last receipt from sessionStorage only
 * (never from the server): customers cannot look up other people's orders.
 */
const KEY = 'ew-last-order'

export interface LastOrder {
  receipt: OrderReceipt
  whatsappUrl: string | null
}

export function saveLastOrder(v: LastOrder) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    /* ignore */
  }
}

export function readLastOrder(): LastOrder | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as LastOrder) : null
  } catch {
    return null
  }
}
