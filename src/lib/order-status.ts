import type { OrderStatus } from '@/types/domain'

/**
 * Allowed order status transitions. Mirrored by `public.admin_update_order_status` (SQL).
 * Stock is deducted when an order leaves `pending` for a fulfilment status, and
 * restored when a deducted order is cancelled or returned — exactly once (idempotent flag).
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
  preparing: ['shipped', 'out_for_delivery', 'delivered', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'returned', 'cancelled'],
  out_for_delivery: ['delivered', 'returned', 'cancelled'],
  delivered: ['returned'],
  cancelled: ['pending'],
  returned: [],
}

export const STOCK_HOLDING_STATUSES: OrderStatus[] = [
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
]

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to)
}

/** Stock action required for a transition, given the current deduction flag. */
export function stockActionFor(to: OrderStatus, stockDeducted: boolean): 'deduct' | 'restore' | null {
  if (!stockDeducted && STOCK_HOLDING_STATUSES.includes(to)) return 'deduct'
  if (stockDeducted && (to === 'cancelled' || to === 'returned')) return 'restore'
  return null
}

export const STATUS_TONE: Record<
  OrderStatus,
  'warning' | 'default' | 'repair' | 'cyan' | 'success' | 'danger' | 'muted'
> = {
  pending: 'warning',
  confirmed: 'default',
  preparing: 'repair',
  shipped: 'cyan',
  out_for_delivery: 'cyan',
  delivered: 'success',
  cancelled: 'danger',
  returned: 'muted',
}
