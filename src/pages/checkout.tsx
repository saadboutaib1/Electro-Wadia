import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { AlertTriangleIcon, LockIcon, ShoppingBagIcon, StoreIcon, TruckIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { toast } from 'sonner'
import { z } from 'zod'
import { BrandLogo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { PageHeader } from '@/components/layout/page-parts'
import { ProductImage } from '@/components/product/product-image'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Alert, EmptyState, Spinner } from '@/components/ui/feedback'
import { Field, fieldAria, Input, NativeSelect, Textarea } from '@/components/ui/input'
import { OrderError } from '@/data/repository'
import { LIMITS } from '@/data/schemas'
import { cart } from '@/features/cart/cart-store'
import { saveLastOrder } from '@/features/cart/last-order'
import { useCart } from '@/features/cart/use-cart'
import { openWhatsAppUrl, useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useCreateOrder, useDeliveryZones, usePaymentMethods } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { isValidMoroccanPhone } from '@/lib/phone'
import { computeTotals } from '@/lib/pricing'
import { cn, uuid } from '@/lib/utils'
import { buildCartMessage } from '@/lib/whatsapp'
import type { DeliveryMethod, OrderSource, PaymentMethodCode } from '@/types/domain'

export default function CheckoutPage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [params] = useSearchParams()
  const preferWhatsApp = params.get('via') === 'whatsapp'
  const c = useCart()
  const wa = useWhatsApp()
  const commerce = wa.settings.commerce
  const { data: zones = [], isLoading: zonesLoading } = useDeliveryZones()
  const { data: payments = [] } = usePaymentMethods()
  const createOrder = useCreateOrder()
  const idempotencyKey = useRef(uuid())
  const [submittingAs, setSubmittingAs] = useState<OrderSource | null>(null)

  const methods: DeliveryMethod[] = [
    ...(commerce.homeDeliveryEnabled ? (['home_delivery'] as const) : []),
    ...(commerce.pickupEnabled ? (['store_pickup'] as const) : []),
  ]

  const schema = useMemo(
    () =>
      z
        .object({
          customerName: z
            .string()
            .trim()
            .min(2, t('validation.nameMin'))
            .max(LIMITS.name, t('validation.tooLong', { max: LIMITS.name })),
          customerPhone: z.string().refine(isValidMoroccanPhone, t('validation.phone')),
          deliveryMethod: z.enum(['home_delivery', 'store_pickup']),
          deliveryZoneId: z.string(),
          address: z
            .string()
            .trim()
            .max(LIMITS.address, t('validation.tooLong', { max: LIMITS.address })),
          notes: z
            .string()
            .trim()
            .max(LIMITS.notes, t('validation.tooLong', { max: LIMITS.notes })),
          paymentMethod: z.enum(['cash_on_delivery', 'pay_in_store']),
          website: z.string().max(0),
        })
        .superRefine((v, ctx) => {
          if (v.deliveryMethod !== 'home_delivery') return
          if (!v.deliveryZoneId)
            ctx.addIssue({ code: 'custom', path: ['deliveryZoneId'], message: t('validation.city') })
          if (v.address.length < 5)
            ctx.addIssue({ code: 'custom', path: ['address'], message: t('validation.address') })
        }),
    [t],
  )
  type FormValues = z.infer<typeof schema>

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customerName: '',
      customerPhone: '',
      deliveryMethod: methods[0] ?? 'store_pickup',
      deliveryZoneId: '',
      address: '',
      notes: '',
      paymentMethod: 'cash_on_delivery',
      website: '',
    },
  })
  const { register, handleSubmit, setValue, formState } = form
  const errors = formState.errors
  const [method, zoneId, payment] = useWatch({
    control: form.control,
    name: ['deliveryMethod', 'deliveryZoneId', 'paymentMethod'],
  })
  const zone = zones.find((z) => z.id === zoneId) ?? null
  const compatiblePayments = payments.filter((p) => p.deliveryMethods.includes(method))

  // Keep the payment method compatible with the chosen delivery method.
  useEffect(() => {
    if (compatiblePayments.length && !compatiblePayments.some((p) => p.code === payment)) {
      setValue('paymentMethod', compatiblePayments[0]?.code as PaymentMethodCode)
    }
  }, [compatiblePayments, payment, setValue])

  const lines = c.orderable.map((d) => ({ unitPrice: d.unitPrice as number, quantity: d.line.quantity }))
  const totals = computeTotals(lines, { method, zone, globalFreeThreshold: commerce.freeDeliveryThreshold })
  const belowMinimum = commerce.minimumOrderAmount > 0 && totals.subtotal < commerce.minimumOrderAmount
  const noZones = method === 'home_delivery' && !zonesLoading && zones.length === 0

  const submit = (source: OrderSource) =>
    handleSubmit(async (v) => {
      setSubmittingAs(source)
      try {
        const receipt = await createOrder.mutateAsync({
          idempotencyKey: idempotencyKey.current,
          source,
          customerName: v.customerName.trim(),
          customerPhone: v.customerPhone,
          deliveryMethod: v.deliveryMethod,
          deliveryZoneId: v.deliveryMethod === 'home_delivery' ? v.deliveryZoneId : null,
          address: v.deliveryMethod === 'home_delivery' ? v.address.trim() : null,
          notes: v.notes.trim() || null,
          paymentMethod: v.paymentMethod,
          locale,
          items: c.orderable.map((d) => ({ productId: d.line.productId, quantity: d.line.quantity })),
          website: v.website,
        })
        // The WhatsApp message uses the server's recomputed prices, never the browser's.
        const whatsappUrl =
          source === 'whatsapp'
            ? wa.orderUrl(
                buildCartMessage(
                  wa.settings,
                  {
                    reference: receipt.reference,
                    lines: receipt.items.map((i) => ({
                      name: i.name,
                      quantity: i.quantity,
                      unitPrice: i.unitPrice,
                    })),
                    subtotal: receipt.subtotal,
                    deliveryFee: receipt.deliveryFee,
                    total: receipt.total,
                    customerName: receipt.customerName,
                    city: receipt.city,
                    deliveryMethod: receipt.deliveryMethod,
                  },
                  locale,
                ),
              )
            : null
        saveLastOrder({ receipt, whatsappUrl })
        cart.clear()
        idempotencyKey.current = uuid()
        void qc.invalidateQueries({ queryKey: ['products-by-ids'] })
        if (whatsappUrl) openWhatsAppUrl(whatsappUrl)
        navigate('/commande/confirmation', { replace: true })
      } catch (err) {
        if (err instanceof OrderError) {
          if (err.code === 'stock') {
            await qc.invalidateQueries({ queryKey: ['products-by-ids'] })
            toast.error(t('checkout.errorStock'))
          } else if (err.code === 'rate_limit') toast.error(t('checkout.errorRateLimit'))
          else if (err.code === 'minimum')
            toast.error(
              t('checkout.belowMinimum', { amount: formatPrice(commerce.minimumOrderAmount, locale) }),
            )
          else toast.error(t('checkout.errorGeneric'))
        } else toast.error(t('checkout.errorGeneric'))
      } finally {
        setSubmittingAs(null)
      }
    })

  if (c.isEmpty) {
    return (
      <div className="container-page py-16">
        <Seo title={t('checkout.title')} noindex />
        <BrandLogo compact alt="" className="mx-auto" />
        <EmptyState
          icon={ShoppingBagIcon}
          title={t('checkout.emptyCart')}
          action={
            <Button asChild size="lg">
              <Link to="/boutique">{t('cart.startShopping')}</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const busy = submittingAs !== null
  const blocked = busy || c.isValidating || c.orderable.length === 0 || belowMinimum || noZones

  return (
    <>
      <Seo title={t('checkout.title')} noindex />
      <PageHeader
        title={t('checkout.title')}
        crumbs={[{ label: t('cart.title'), to: '/panier' }, { label: t('checkout.title') }]}
        actions={<BrandLogo compact alt="" />}
      />
      <form
        noValidate
        onSubmit={submit(preferWhatsApp ? 'whatsapp' : 'website')}
        className="container-page grid gap-8 lg:grid-cols-[1fr_400px]"
      >
        <div className="space-y-6">
          <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-bold">{t('checkout.contact')}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={t('checkout.fullName')}
                htmlFor="customerName"
                error={errors.customerName?.message}
              >
                <Input
                  {...register('customerName')}
                  {...fieldAria('customerName', errors.customerName?.message)}
                  autoComplete="name"
                  maxLength={LIMITS.name}
                />
              </Field>
              <Field
                label={t('checkout.phone')}
                htmlFor="customerPhone"
                error={errors.customerPhone?.message}
                hint={t('checkout.phoneHint')}
              >
                <Input
                  {...register('customerPhone')}
                  {...fieldAria('customerPhone', errors.customerPhone?.message, true)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  dir="ltr"
                  className="text-start rtl:text-end"
                  maxLength={20}
                />
              </Field>
            </div>
            {/* Honeypot: hidden from humans and assistive tech, bots tend to fill it. */}
            <div aria-hidden className="absolute -start-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="website">Website</label>
              <input id="website" tabIndex={-1} autoComplete="off" {...register('website')} />
            </div>
          </section>

          <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-bold">{t('checkout.deliveryMethod')}</h2>
            <div
              className="grid gap-3 sm:grid-cols-2"
              role="radiogroup"
              aria-label={t('checkout.deliveryMethod')}
            >
              {methods.map((m) => (
                <label
                  key={m}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition',
                    method === m ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
                  )}
                >
                  <input
                    type="radio"
                    value={m}
                    {...register('deliveryMethod')}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <span className="bg-primary/10 text-primary grid size-10 shrink-0 place-items-center rounded-xl">
                    {m === 'home_delivery' ? (
                      <TruckIcon className="size-5" />
                    ) : (
                      <StoreIcon className="size-5" />
                    )}
                  </span>
                  <span>
                    <span className="block font-semibold">{t(`checkout.${m}`)}</span>
                    <span className="text-muted-foreground text-sm">{t(`checkout.${m}Text`)}</span>
                  </span>
                </label>
              ))}
            </div>

            {method === 'home_delivery' ? (
              noZones ? (
                <Alert tone="warning" icon={AlertTriangleIcon} className="mt-5">
                  {t('checkout.noZones')}
                </Alert>
              ) : (
                <div className="mt-5 grid gap-4">
                  <Field
                    label={t('checkout.city')}
                    htmlFor="deliveryZoneId"
                    error={errors.deliveryZoneId?.message}
                  >
                    <NativeSelect
                      {...register('deliveryZoneId')}
                      {...fieldAria('deliveryZoneId', errors.deliveryZoneId?.message)}
                    >
                      <option value="">{t('checkout.chooseCity')}</option>
                      {zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {tr(z.city, locale)} — {z.fee > 0 ? formatPrice(z.fee, locale) : t('cart.free')}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  {zone?.estimatedDelay && (
                    <p className="text-muted-foreground -mt-2 text-sm">
                      {t('checkout.estimatedDelay', { delay: tr(zone.estimatedDelay, locale) })}
                    </p>
                  )}
                  <Field label={t('checkout.address')} htmlFor="address" error={errors.address?.message}>
                    <Textarea
                      {...register('address')}
                      {...fieldAria('address', errors.address?.message)}
                      rows={2}
                      autoComplete="street-address"
                      placeholder={t('checkout.addressPlaceholder')}
                      maxLength={LIMITS.address}
                    />
                  </Field>
                  {commerce.deliveryInstructions && (
                    <p className="text-muted-foreground text-sm">
                      {tr(commerce.deliveryInstructions, locale)}
                    </p>
                  )}
                </div>
              )
            ) : (
              commerce.pickupInfo && (
                <Alert tone="info" icon={StoreIcon} className="mt-5">
                  <strong className="block">{t('checkout.pickupAt')}</strong>
                  {tr(commerce.pickupInfo, locale)}
                </Alert>
              )
            )}
            <Field
              label={t('checkout.notes')}
              htmlFor="notes"
              optional={t('common.optional')}
              error={errors.notes?.message}
              className="mt-4"
            >
              <Textarea
                {...register('notes')}
                {...fieldAria('notes', errors.notes?.message)}
                rows={2}
                placeholder={t('checkout.notesPlaceholder')}
                maxLength={LIMITS.notes}
              />
            </Field>
          </section>

          <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-bold">{t('checkout.paymentMethod')}</h2>
            <div className="grid gap-3" role="radiogroup" aria-label={t('checkout.paymentMethod')}>
              {compatiblePayments.map((p) => (
                <label
                  key={p.code}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition',
                    payment === p.code
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/40',
                  )}
                >
                  <input
                    type="radio"
                    value={p.code}
                    {...register('paymentMethod')}
                    className="mt-1 accent-[var(--primary)]"
                  />
                  <span>
                    <span className="block font-semibold">{tr(p.label, locale)}</span>
                    {p.description && (
                      <span className="text-muted-foreground text-sm">{tr(p.description, locale)}</span>
                    )}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-muted-foreground mt-4 flex items-center gap-2 text-sm">
              <LockIcon className="size-4" /> {t('checkout.secureNotice')}
            </p>
          </section>
        </div>

        <aside className="border-border/70 bg-card shadow-soft h-fit space-y-4 rounded-2xl border p-5 sm:p-6 lg:sticky lg:top-36">
          <h2 className="text-lg font-bold">{t('checkout.summary')}</h2>
          {c.hasIssues && (
            <Alert tone="warning" icon={AlertTriangleIcon}>
              {t('cart.unavailableItems')}{' '}
              <Link to="/panier" className="font-semibold underline">
                {t('cart.viewCart')}
              </Link>
            </Alert>
          )}
          <ul className="max-h-72 space-y-3 overflow-y-auto">
            {c.orderable.map((d) => (
              <li key={d.line.productId} className="flex items-center gap-3 text-sm">
                <span className="bg-muted/40 relative size-14 shrink-0 overflow-hidden rounded-lg border">
                  <ProductImage src={d.product?.images[0]?.url ?? d.line.snapshot.imageUrl} alt="" />
                  <span className="bg-navy absolute -end-1 -top-1 grid size-5 place-items-center rounded-full text-[0.65rem] font-bold text-white">
                    {d.line.quantity}
                  </span>
                </span>
                <span className="line-clamp-2 flex-1">
                  {tr(d.product?.name ?? d.line.snapshot.name, locale)}
                </span>
                <span className="font-semibold tabular-nums">
                  {formatPrice((d.unitPrice ?? 0) * d.line.quantity, locale)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t('cart.subtotal')}</dt>
              <dd className="font-semibold tabular-nums">{formatPrice(totals.subtotal, locale)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t('cart.delivery')}</dt>
              <dd className="font-semibold tabular-nums">
                {method === 'home_delivery' && !zone
                  ? t('cart.deliveryCalculated')
                  : totals.deliveryFee === 0
                    ? t('cart.free')
                    : formatPrice(totals.deliveryFee, locale)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between border-t pt-3">
              <dt className="font-bold">{t('checkout.totalToPay')}</dt>
              <dd className="text-2xl font-extrabold tabular-nums">{formatPrice(totals.total, locale)}</dd>
            </div>
          </dl>
          {belowMinimum && (
            <Alert tone="warning" icon={AlertTriangleIcon}>
              {t('checkout.belowMinimum', { amount: formatPrice(commerce.minimumOrderAmount, locale) })}
            </Alert>
          )}
          <Button
            type="button"
            size="xl"
            className="w-full"
            variant={preferWhatsApp ? 'outline' : 'primary'}
            disabled={blocked}
            onClick={submit('website')}
          >
            {submittingAs === 'website' ? <Spinner /> : null}
            {submittingAs === 'website' ? t('checkout.placing') : t('checkout.placeOrder')}
          </Button>
          {wa.canOrderCart && (
            <>
              <Button
                type="button"
                size="xl"
                variant="whatsapp"
                className="w-full"
                disabled={blocked}
                onClick={submit('whatsapp')}
              >
                {submittingAs === 'whatsapp' ? <Spinner /> : <WhatsAppIcon className="size-5" />}
                {t('checkout.sendWhatsApp')}
              </Button>
              <p className="text-muted-foreground text-xs leading-relaxed">{t('checkout.whatsAppHint')}</p>
            </>
          )}
          <p className="text-muted-foreground text-xs">{t('cart.priceNotice')}</p>
        </aside>
      </form>
    </>
  )
}
