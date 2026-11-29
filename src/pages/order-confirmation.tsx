import { CheckCircle2Icon, ClipboardListIcon, CopyIcon, MessageCircleIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { BrandLogo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Seo } from '@/components/seo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/feedback'
import { readLastOrder } from '@/features/cart/last-order'
import { openWhatsAppUrl } from '@/features/whatsapp/use-whatsapp'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { deliveryMethodLabel } from '@/lib/whatsapp'

export default function OrderConfirmationPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const settings = useSiteSettings()
  const [last] = useState(readLastOrder)

  if (!last) {
    return (
      <div className="container-page py-16">
        <Seo title={t('order.details')} noindex />
        <BrandLogo compact alt="" className="mx-auto" />
        <EmptyState
          icon={ClipboardListIcon}
          title={t('order.notFound')}
          action={
            <Button asChild>
              <Link to="/">{t('order.backHome')}</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const { receipt, whatsappUrl } = last
  const isWhatsApp = receipt.source === 'whatsapp'

  return (
    <div className="container-page max-w-3xl py-10">
      <Seo title={t('order.confirmedTitle')} noindex />
      <div className="border-border/70 bg-card shadow-soft rounded-3xl border p-6 text-center sm:p-10">
        <BrandLogo className="mx-auto mb-6" />
        <div className="bg-success/12 text-success animate-pop mx-auto grid size-16 place-items-center rounded-full">
          {isWhatsApp ? <MessageCircleIcon className="size-8" /> : <CheckCircle2Icon className="size-8" />}
        </div>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {isWhatsApp ? t('order.whatsappTitle') : t('order.confirmedTitle')}
        </h1>
        <p className="text-muted-foreground mx-auto mt-3 max-w-lg">
          {isWhatsApp ? t('order.whatsappText') : tr(settings.commerce.orderConfirmationMessage, locale)}
        </p>
        <div className="bg-muted/60 mx-auto mt-6 inline-flex flex-col items-center gap-2 rounded-2xl px-6 py-4">
          <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
            {t('order.reference')}
          </span>
          <button
            type="button"
            className="flex items-center gap-2 text-xl font-extrabold tracking-wide"
            dir="ltr"
            onClick={() =>
              void navigator.clipboard
                ?.writeText(receipt.reference)
                .then(() => toast.success(t('common.copied')))
            }
          >
            {receipt.reference} <CopyIcon className="text-muted-foreground size-4" />
          </button>
          <Badge variant="warning">{t('order.statusPending')}</Badge>
        </div>
        {whatsappUrl && (
          <div className="mt-6">
            <Button size="xl" variant="whatsapp" onClick={() => openWhatsAppUrl(whatsappUrl)}>
              <WhatsAppIcon className="size-5" />
              {t('order.openWhatsApp')}
            </Button>
          </div>
        )}
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-6">
          <h2 className="mb-4 font-bold">{t('order.details')}</h2>
          <ul className="space-y-2 text-sm">
            {receipt.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-3">
                <span className="text-muted-foreground">
                  {i.quantity} × {tr(i.name, locale)}
                </span>
                <span className="font-semibold tabular-nums">{formatPrice(i.lineTotal, locale)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t('cart.subtotal')}</dt>
              <dd className="tabular-nums">{formatPrice(receipt.subtotal, locale)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t('cart.delivery')}</dt>
              <dd className="tabular-nums">
                {receipt.deliveryFee ? formatPrice(receipt.deliveryFee, locale) : t('cart.free')}
              </dd>
            </div>
            <div className="flex justify-between text-base font-bold">
              <dt>{t('cart.total')}</dt>
              <dd className="tabular-nums">{formatPrice(receipt.total, locale)}</dd>
            </div>
            <div className="flex justify-between pt-2">
              <dt className="text-muted-foreground">{t('checkout.deliveryMethod')}</dt>
              <dd>{deliveryMethodLabel(receipt.deliveryMethod, locale)}</dd>
            </div>
          </dl>
        </section>
        <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-6">
          <h2 className="mb-4 font-bold">{t('order.nextSteps')}</h2>
          <ol className="space-y-4 text-sm">
            {[t('order.step1'), t('order.step2'), t('order.step3')].map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold">
                  {i + 1}
                </span>
                <span className="text-muted-foreground pt-1">{s}</span>
              </li>
            ))}
          </ol>
          <Button asChild variant="outline" className="mt-6 w-full">
            <Link to="/">{t('order.backHome')}</Link>
          </Button>
        </section>
      </div>
    </div>
  )
}
