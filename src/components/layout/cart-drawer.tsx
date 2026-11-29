import { AlertTriangleIcon, ShoppingBagIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { QuantityInput } from '@/components/product/product-bits'
import { ProductImage } from '@/components/product/product-image'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { cart } from '@/features/cart/cart-store'
import { useCart, type CartDetailLine } from '@/features/cart/use-cart'
import { ui, useUi } from '@/features/ui/ui-store'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { remainingForFreeDelivery } from '@/lib/pricing'
import { cn } from '@/lib/utils'

export function CartLineRow({
  d,
  onNavigate,
  compact,
}: {
  d: CartDetailLine
  onNavigate?: () => void
  compact?: boolean
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const name = tr(d.product?.name ?? d.line.snapshot.name, locale)
  const href = `/produit/${d.line.snapshot.slug}`
  return (
    <li className={cn('flex gap-3 py-4', d.unavailable && 'opacity-80')}>
      <Link
        to={href}
        onClick={onNavigate}
        className={cn(
          'bg-muted/40 shrink-0 overflow-hidden rounded-xl border',
          compact ? 'size-20' : 'size-24',
        )}
      >
        <ProductImage src={d.product?.images[0]?.url ?? d.line.snapshot.imageUrl} alt={name} />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start gap-2">
          <Link
            to={href}
            onClick={onNavigate}
            className="hover:text-primary line-clamp-2 flex-1 text-sm leading-snug font-semibold"
          >
            {name}
          </Link>
          <button
            type="button"
            onClick={() => cart.remove(d.line.productId)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive -me-1 -mt-1 rounded-lg p-1.5 transition"
            aria-label={t('cart.remove', { name })}
          >
            <Trash2Icon className="size-4" />
          </button>
        </div>
        {d.unavailable ? (
          <span className="text-destructive mt-1 inline-flex items-center gap-1 text-xs font-semibold">
            <AlertTriangleIcon className="size-3.5" /> {t('cart.itemUnavailable')}
          </span>
        ) : (
          <span className="text-muted-foreground mt-0.5 text-xs">
            {t('cart.unitPrice')} :{' '}
            {d.unitPrice == null ? t('product.priceOnRequest') : formatPrice(d.unitPrice, locale)}
          </span>
        )}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <QuantityInput
            size="sm"
            value={d.line.quantity}
            max={d.max}
            onChange={(q) => cart.setQuantity(d.line.productId, q)}
          />
          <span className="font-bold tabular-nums">
            {d.unitPrice == null ? '—' : formatPrice(d.unitPrice * d.line.quantity, locale)}
          </span>
        </div>
      </div>
    </li>
  )
}

export function CartDrawer() {
  const { t } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const open = useUi((s) => s.cartOpen)
  const c = useCart()
  const wa = useWhatsApp()
  const close = () => ui.set({ cartOpen: false })
  const remaining = remainingForFreeDelivery(c.subtotal, null, wa.settings.commerce.freeDeliveryThreshold)

  return (
    <Sheet open={open} onOpenChange={(o) => ui.set({ cartOpen: o })}>
      <SheetContent side="end">
        <div className="border-b px-5 py-4 pe-14">
          <SheetTitle className="flex items-center gap-2">
            <BrandLogo compact alt="" className="size-8" />
            {t('cart.title')}
            {c.count > 0 && (
              <span className="text-muted-foreground text-sm font-medium">
                ({t('cart.items', { count: c.count })})
              </span>
            )}
          </SheetTitle>
          <SheetDescription className="sr-only">{t('cart.title')}</SheetDescription>
        </div>

        {c.isEmpty ? (
          <EmptyState
            icon={ShoppingBagIcon}
            title={t('cart.empty')}
            text={t('cart.emptyText')}
            className="my-auto"
            action={
              <Button onClick={() => (close(), navigate('/boutique'))}>{t('cart.startShopping')}</Button>
            }
          />
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              {remaining != null && (
                <div className="bg-success/8 text-success mt-4 rounded-xl p-3 text-xs font-medium">
                  {remaining > 0
                    ? t('cart.freeDeliveryLeft', { amount: formatPrice(remaining, locale) })
                    : t('cart.freeDeliveryReached')}
                </div>
              )}
              {c.hasIssues && (
                <Alert tone="warning" icon={AlertTriangleIcon} className="mt-4">
                  {t('cart.unavailableItems')}
                </Alert>
              )}
              <ul className="divide-y">
                {c.details.map((d) => (
                  <CartLineRow key={d.line.productId} d={d} onNavigate={close} compact />
                ))}
              </ul>
            </div>
            <div className="bg-muted/30 pb-safe space-y-3 border-t p-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <span className="text-lg font-extrabold tabular-nums">{formatPrice(c.subtotal, locale)}</span>
              </div>
              <p className="text-muted-foreground text-xs">{t('cart.deliveryCalculated')}</p>
              <Button
                size="lg"
                className="w-full"
                disabled={c.orderable.length === 0}
                onClick={() => (close(), navigate('/commande'))}
              >
                {t('cart.checkout')}
              </Button>
              {wa.canOrderCart && (
                <Button
                  size="lg"
                  variant="whatsapp"
                  className="w-full"
                  disabled={c.orderable.length === 0}
                  onClick={() => (close(), navigate('/commande?via=whatsapp'))}
                >
                  <WhatsAppIcon className="size-5" />
                  {t('cart.orderWhatsApp')}
                </Button>
              )}
              <Button
                variant="link"
                size="sm"
                className="w-full"
                onClick={() => (close(), navigate('/panier'))}
              >
                {t('cart.viewCart')}
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
