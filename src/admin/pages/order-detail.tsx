import {
  ArrowLeftIcon,
  MessageCircleWarningIcon,
  PackageCheckIcon,
  PackageIcon,
  PhoneIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { ProductImage } from '@/components/product/product-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, ErrorState, PageLoader, Spinner } from '@/components/ui/feedback'
import { Field, NativeSelect, Textarea } from '@/components/ui/input'
import { useLocale } from '@/i18n'
import { formatDate, formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { ORDER_TRANSITIONS, STATUS_TONE, stockActionFor } from '@/lib/order-status'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { buildWhatsAppUrl, deliveryMethodLabel } from '@/lib/whatsapp'
import type { OrderStatus } from '@/types/domain'
import { AdminPage, ConfirmButton, Panel } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

export default function OrderDetailPage() {
  const { id = '' } = useParams()
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const { data: order, isLoading, isError, refetch } = useAdminQuery(['order', id], (r) => r.getOrder(id))
  const { data: payments } = useAdminQuery(['payment-methods'], (r) => r.listAllPaymentMethods())
  const [next, setNext] = useState<OrderStatus | ''>('')
  const [note, setNote] = useState('')
  const [internal, setInternal] = useState('')
  useEffect(() => setInternal(order?.internalNotes ?? ''), [order?.internalNotes])

  const updateStatus = useAdminMutation(
    (r, v: { status: OrderStatus; note: string }) => r.updateOrderStatus(id, v.status, v.note || null),
    {
      onSuccess: () => {
        setNext('')
        setNote('')
      },
    },
  )
  const saveNotes = useAdminMutation((r, v: string) => r.updateOrderNotes(id, v.trim() || null))

  if (isLoading) return <PageLoader />
  if (isError) return <ErrorState onRetry={() => void refetch()} />
  if (!order) return <ErrorState message={t('orders.notFound')} />

  const allowed = ORDER_TRANSITIONS[order.status]
  const stockAction = next ? stockActionFor(next, order.stockDeducted) : null
  const greeting =
    order.locale === 'ar'
      ? `السلام عليكم ${order.customerName}، بخصوص طلبكم ${order.reference}`
      : `Bonjour ${order.customerName}, concernant votre commande ${order.reference}`

  const apply = () => next && updateStatus.mutate({ status: next, note })

  return (
    <AdminPage
      title={t('orders.detail', { reference: order.reference })}
      subtitle={formatDate(order.createdAt, locale, true)}
      actions={
        <Button variant="outline" asChild>
          <Link to="/admin/commandes">
            <ArrowLeftIcon className="rtl:rotate-180" /> {t('actions.back')}
          </Link>
        </Button>
      }
    >
      {order.source === 'whatsapp' && order.status === 'pending' && (
        <Alert tone="warning" icon={MessageCircleWarningIcon} className="mb-4">
          {t('orders.whatsappRequest')}
        </Alert>
      )}
      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid h-fit gap-6">
          <Panel
            title={t('orders.items')}
            actions={
              <div className="flex flex-wrap gap-2">
                <Badge variant={STATUS_TONE[order.status]}>{tc(`status.${order.status}`)}</Badge>
                <Badge variant={order.source === 'whatsapp' ? 'success' : 'default'}>
                  {t(`orders.sources.${order.source}`)}
                </Badge>
              </div>
            }
          >
            <ul className="divide-y">
              {order.items.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <span className="bg-muted/40 size-14 shrink-0 overflow-hidden rounded-lg border">
                    <ProductImage src={i.imageUrl} alt="" />
                  </span>
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link
                        to={`/admin/produits/${i.productId}`}
                        className="hover:text-primary line-clamp-2 font-medium"
                      >
                        {tr(i.productName, locale)}
                      </Link>
                    ) : (
                      <span className="line-clamp-2 font-medium">{tr(i.productName, locale)}</span>
                    )}
                    <span className="text-muted-foreground text-xs">
                      {i.sku} · {i.quantity} × {formatPrice(i.unitPrice, locale)}
                    </span>
                  </div>
                  <span className="font-semibold tabular-nums">{formatPrice(i.lineTotal, locale)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t('orders.subtotal')}</dt>
                <dd className="tabular-nums">{formatPrice(order.subtotal, locale)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{t('orders.deliveryFee')}</dt>
                <dd className="tabular-nums">{formatPrice(order.deliveryFee, locale)}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>{t('orders.total')}</dt>
                <dd className="tabular-nums">{formatPrice(order.total, locale)}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title={t('orders.changeStatus')} description={t('orders.stockHint')}>
            <p className="mb-4 flex items-center gap-2 text-sm">
              {order.stockDeducted ? (
                <PackageCheckIcon className="text-success size-4" />
              ) : (
                <PackageIcon className="text-muted-foreground size-4" />
              )}
              {order.stockDeducted ? t('orders.stockDeducted') : t('orders.stockNotDeducted')}
            </p>
            {allowed.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t('orders.invalidTransition')}</p>
            ) : (
              <div className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label={t('common.status')} htmlFor="next">
                    <NativeSelect
                      id="next"
                      value={next}
                      onChange={(e) => setNext(e.target.value as OrderStatus)}
                    >
                      <option value="">—</option>
                      {allowed.map((s) => (
                        <option key={s} value={s}>
                          {tc(`status.${s}`)}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                  <Field label={t('orders.statusNote')} htmlFor="snote">
                    <Textarea
                      id="snote"
                      rows={1}
                      value={note}
                      maxLength={1000}
                      onChange={(e) => setNote(e.target.value)}
                      className="min-h-11"
                    />
                  </Field>
                </div>
                {stockAction && (
                  <p className="text-warning text-xs font-medium">
                    {stockAction === 'deduct' ? t('orders.willDeduct') : t('orders.willRestore')}
                  </p>
                )}
                {next === 'cancelled' ? (
                  <ConfirmButton
                    variant="destructive"
                    description={t('confirm.cancelOrder')}
                    onConfirm={apply}
                    disabled={updateStatus.isPending}
                    className="bg-destructive hover:bg-destructive/90 w-fit text-white"
                  >
                    {t('orders.updateStatus')}
                  </ConfirmButton>
                ) : (
                  <Button className="w-fit" disabled={!next || updateStatus.isPending} onClick={apply}>
                    {updateStatus.isPending && <Spinner />} {t('orders.updateStatus')}
                  </Button>
                )}
              </div>
            )}
          </Panel>

          <Panel title={t('orders.history')}>
            <ol className="relative space-y-4 border-s ps-5">
              {order.history.map((h) => (
                <li key={h.id} className="relative">
                  <span className="bg-primary ring-card absolute -start-[1.65rem] top-1 size-3 rounded-full ring-4" />
                  <p className="text-sm font-semibold">
                    {h.fromStatus ? `${tc(`status.${h.fromStatus}`)} → ` : ''}
                    {tc(`status.${h.toStatus}`)}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    {formatDate(h.createdAt, locale, true)}
                    {h.changedBy ? ` · ${h.changedBy}` : ''}
                  </p>
                  {h.note && <p className="mt-1 text-sm">{h.note}</p>}
                </li>
              ))}
            </ol>
          </Panel>
        </div>

        <div className="grid h-fit gap-6">
          <Panel title={t('orders.customer')}>
            <dl className="grid gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground text-xs">{t('common.name')}</dt>
                <dd className="font-semibold">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">{t('orders.phone')}</dt>
                <dd className="font-semibold" dir="ltr">
                  {formatMoroccanPhone(order.customerPhone)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">{t('orders.deliveryMethod')}</dt>
                <dd>
                  {deliveryMethodLabel(order.deliveryMethod, locale)} · {order.city}
                </dd>
              </div>
              {order.address && (
                <div>
                  <dt className="text-muted-foreground text-xs">{t('orders.address')}</dt>
                  <dd className="whitespace-pre-line">{order.address}</dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground text-xs">{t('orders.paymentMethod')}</dt>
                <dd>
                  {tr(payments?.find((m) => m.code === order.paymentMethod)?.label, locale) ||
                    order.paymentMethod}
                </dd>
              </div>
              {order.notes && (
                <div>
                  <dt className="text-muted-foreground text-xs">{t('orders.notes')}</dt>
                  <dd className="bg-muted/60 rounded-lg p-2.5 whitespace-pre-line">{order.notes}</dd>
                </div>
              )}
            </dl>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" asChild>
                <a href={telHref(order.customerPhone)}>
                  <PhoneIcon /> {t('actions.call')}
                </a>
              </Button>
              <Button variant="whatsapp" asChild>
                <a
                  href={buildWhatsAppUrl(order.customerPhone, greeting)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <WhatsAppIcon className="size-4" /> {t('actions.whatsapp')}
                </a>
              </Button>
            </div>
          </Panel>
          <Panel title={t('orders.internalNotes')} description={t('orders.internalNotesHint')}>
            <Textarea
              rows={4}
              value={internal}
              maxLength={4000}
              onChange={(e) => setInternal(e.target.value)}
              aria-label={t('orders.internalNotes')}
            />
            <Button
              className="mt-3"
              size="sm"
              variant="navy"
              disabled={saveNotes.isPending || internal === (order.internalNotes ?? '')}
              onClick={() => saveNotes.mutate(internal)}
            >
              {t('actions.save')}
            </Button>
          </Panel>
        </div>
      </div>
    </AdminPage>
  )
}
