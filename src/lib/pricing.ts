import type { DeliveryMethod, DeliveryZone, Product, StockState } from '@/types/domain'

/**
 * Pricing rules. The SQL function `public.create_order` re-implements the
 * same rules server-side: the browser's numbers are for display only.
 */

/** Round to 2 decimals to avoid floating point noise in totals. */
export const money = (n: number) => Math.round(n * 100) / 100

type PromoFields = Pick<Product, 'price' | 'promoPrice' | 'promoStartsAt' | 'promoEndsAt'>

export function isPromoActive(p: PromoFields, now = new Date()): boolean {
  if (p.price == null || p.promoPrice == null) return false
  if (p.promoPrice <= 0 || p.promoPrice >= p.price) return false
  if (p.promoStartsAt && new Date(p.promoStartsAt) > now) return false
  if (p.promoEndsAt && new Date(p.promoEndsAt) < now) return false
  return true
}

/** The price a customer actually pays, or `null` for "Prix sur demande". */
export function effectivePrice(p: Product, now = new Date()): number | null {
  if (p.priceOnRequest || p.price == null) return null
  return isPromoActive(p, now) ? (p.promoPrice as number) : p.price
}

/** Real discount percentage, rounded down so a promotion is never overstated. */
export function discountPercent(p: Product, now = new Date()): number | null {
  if (p.priceOnRequest || !isPromoActive(p, now) || p.price == null || p.promoPrice == null) return null
  return Math.floor(((p.price - p.promoPrice) / p.price) * 100)
}

export function stockState(p: Pick<Product, 'stock' | 'lowStockThreshold' | 'availabilityMode'>): StockState {
  if (p.availabilityMode === 'unavailable') return 'unavailable'
  if (p.stock <= 0) return p.availabilityMode === 'on_order' ? 'on_order' : 'out_of_stock'
  if (p.stock <= p.lowStockThreshold) return 'low_stock'
  return 'in_stock'
}

/** Can the product be added to the cart and ordered online? */
export function isPurchasable(p: Product): boolean {
  const s = stockState(p)
  return p.status === 'published' && effectivePrice(p) !== null && (s === 'in_stock' || s === 'low_stock')
}

/** Maximum quantity a customer may order for one product. */
export function maxOrderable(p: Product, perItemCap: number): number {
  if (!isPurchasable(p)) return 0
  return Math.max(0, Math.min(p.stock, perItemCap))
}

export interface DeliveryContext {
  method: DeliveryMethod
  zone: DeliveryZone | null
  subtotal: number
  globalFreeThreshold: number | null
}

/** Delivery fee — must stay in sync with `public.compute_delivery_fee` (SQL). */
export function computeDeliveryFee({ method, zone, subtotal, globalFreeThreshold }: DeliveryContext): number {
  if (method === 'store_pickup' || !zone) return 0
  const threshold = zone.freeThreshold ?? globalFreeThreshold
  if (threshold != null && threshold > 0 && subtotal >= threshold) return 0
  return money(zone.fee)
}

export interface PricedLine {
  unitPrice: number
  quantity: number
}

export function computeSubtotal(lines: PricedLine[]): number {
  return money(lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0))
}

export function computeTotals(lines: PricedLine[], ctx: Omit<DeliveryContext, 'subtotal'>) {
  const subtotal = computeSubtotal(lines)
  const deliveryFee = lines.length ? computeDeliveryFee({ ...ctx, subtotal }) : 0
  return { subtotal, deliveryFee, total: money(subtotal + deliveryFee) }
}

/** Amount left to reach free delivery, or null when no threshold applies. */
export function remainingForFreeDelivery(
  subtotal: number,
  zone: DeliveryZone | null,
  globalThreshold: number | null,
): number | null {
  const threshold = zone?.freeThreshold ?? globalThreshold
  if (threshold == null || threshold <= 0) return null
  return subtotal >= threshold ? 0 : money(threshold - subtotal)
}
