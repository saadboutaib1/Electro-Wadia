import { AlertTriangleIcon, ShoppingBagIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { CartLineRow } from '@/components/layout/cart-drawer'
import { PageHeader } from '@/components/layout/page-parts'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Alert, EmptyState } from '@/components/ui/feedback'
import { cart } from '@/features/cart/cart-store'
import { useCart } from '@/features/cart/use-cart'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { remainingForFreeDelivery } from '@/lib/pricing'

export default function CartPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const c = useCart()
  const wa = useWhatsApp()
  const remaining = remainingForFreeDelivery(c.subtotal, null, wa.settings.commerce.freeDeliveryThreshold)
  const belowMinimum = c.minimum > 0 && c.subtotal < c.minimum

  return (
    <>
      <Seo title={t('cart.title')} noindex />
      <PageHeader
        title={t('cart.title')}
        crumbs={[{ label: t('cart.title') }]}
        actions={<BrandLogo compact alt="" />}
      />
      <div className="container-page">
        {c.isEmpty ? (
          <EmptyState
            icon={ShoppingBagIcon}
            title={t('cart.empty')}
            text={t('cart.emptyText')}
            action={
              <Button size="lg" asChild>
                <Link to="/boutique">{t('cart.startShopping')}</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="border-border/70 bg-card shadow-soft rounded-2xl border px-5 sm:px-6">
              {c.hasIssues && (
                <Alert tone="warning" icon={AlertTriangleIcon} className="mt-5">
                  {t('cart.unavailableItems')}
                </Alert>
              )}
              <ul className="divide-y">
                {c.details.map((d) => (
                  <CartLineRow key={d.line.productId} d={d} />
                ))}
              </ul>
              <div className="flex justify-between border-t py-4">
                <Button variant="link" asChild>
                  <Link to="/boutique">{t('cart.continueShopping')}</Link>
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive" onClick={cart.clear}>
                  {t('cart.clear')}
                </Button>
              </div>
            </div>
            <aside className="border-border/70 bg-card shadow-soft h-fit space-y-4 rounded-2xl border p-6 lg:sticky lg:top-36">
              <h2 className="text-lg font-bold">{t('checkout.summary')}</h2>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('cart.subtotal')}</span>
                <span className="font-semibold tabular-nums">{formatPrice(c.subtotal, locale)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('cart.delivery')}</span>
                <span className="text-muted-foreground">{t('cart.deliveryCalculated')}</span>
              </div>
              {remaining != null && (
                <p className="bg-success/8 text-success rounded-xl p-3 text-xs font-medium">
                  {remaining > 0
                    ? t('cart.freeDeliveryLeft', { amount: formatPrice(remaining, locale) })
                    : t('cart.freeDeliveryReached')}
                </p>
              )}
              {belowMinimum && (
                <Alert tone="warning" icon={AlertTriangleIcon}>
                  {t('cart.minimumOrder', { amount: formatPrice(c.minimum, locale) })}
                </Alert>
              )}
              <Button
                size="lg"
                className="w-full"
                disabled={!c.orderable.length || belowMinimum}
                onClick={() => navigate('/commande')}
              >
                {t('cart.checkout')}
              </Button>
              {wa.canOrderCart && (
                <Button
                  size="lg"
                  variant="whatsapp"
                  className="w-full"
                  disabled={!c.orderable.length || belowMinimum}
                  onClick={() => navigate('/commande?via=whatsapp')}
                >
                  <WhatsAppIcon className="size-5" />
                  {t('cart.orderWhatsApp')}
                </Button>
              )}
              <p className="text-muted-foreground text-xs">{t('cart.priceNotice')}</p>
            </aside>
          </div>
        )}
      </div>
    </>
  )
}
