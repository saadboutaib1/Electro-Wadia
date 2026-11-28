import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useProductsByIds, useSiteSettings } from '@/hooks/queries'
import { computeSubtotal, effectivePrice, maxOrderable } from '@/lib/pricing'
import type { Product } from '@/types/domain'
import { cart, useCartLines, type CartLine } from './cart-store'

export interface CartDetailLine {
  line: CartLine
  product: Product | null
  /** Current price (fresh data when available, snapshot otherwise). */
  unitPrice: number | null
  max: number
  unavailable: boolean
}

/**
 * Cart lines joined with *fresh* product data. Quantities are clamped to the
 * available stock and price changes are reflected immediately.
 */
export function useCart() {
  const { t } = useTranslation()
  const settings = useSiteSettings()
  const lines = useCartLines()
  const ids = useMemo(() => lines.map((l) => l.productId), [lines])
  const query = useProductsByIds(ids)
  const cap = settings.commerce.maxQuantityPerItem
  const fresh = query.data
  const notified = useRef(false)

  useEffect(() => {
    if (!fresh || !query.isSuccess || query.isPlaceholderData) return
    const changed = cart.reconcile(fresh, cap, maxOrderable)
    if (changed && !notified.current) {
      notified.current = true
      toast.info(t('cart.quantityAdjusted'))
    }
  }, [fresh, query.isSuccess, query.isPlaceholderData, cap, t])

  const details: CartDetailLine[] = lines.map((line) => {
    const product = fresh?.find((p) => p.id === line.productId) ?? null
    const loaded = !!fresh && !query.isPlaceholderData
    const max = product ? maxOrderable(product, cap) : 0
    return {
      line,
      product,
      unitPrice: product ? effectivePrice(product) : line.snapshot.price,
      max: product ? max : cap,
      unavailable: loaded && (!product || max <= 0 || line.quantity > max),
    }
  })

  const orderable = details.filter((d) => !d.unavailable && d.unitPrice != null)
  const subtotal = computeSubtotal(
    orderable.map((d) => ({ unitPrice: d.unitPrice as number, quantity: d.line.quantity })),
  )
  const count = lines.reduce((n, l) => n + l.quantity, 0)

  return {
    details,
    orderable,
    subtotal,
    count,
    isEmpty: lines.length === 0,
    hasIssues: details.some((d) => d.unavailable),
    isValidating: ids.length > 0 && (query.isLoading || query.isPlaceholderData),
    minimum: settings.commerce.minimumOrderAmount,
  }
}
