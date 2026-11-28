import { DownloadIcon, ShoppingCartIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { NativeSelect } from '@/components/ui/input'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { getAdmin } from '@/data'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useLocale } from '@/i18n'
import { downloadCsv } from '@/lib/csv'
import { formatDate, formatPrice } from '@/lib/format'
import { STATUS_TONE } from '@/lib/order-status'
import { formatMoroccanPhone } from '@/lib/phone'
import { ORDER_STATUSES, type OrderSource, type OrderStatus } from '@/types/domain'
import { AdminPage, AdminSearch, Pager, Panel } from '../admin-ui'
import { useAdminQuery } from '../use-admin'

export default function OrdersPage() {
  const { t } = useTranslation('admin')
  const { t: tc } = useTranslation()
  const locale = useLocale()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [exporting, setExporting] = useState(false)
  const debounced = useDebouncedValue(search, 300)
  const status = (params.get('statut') as OrderStatus | null) ?? undefined
  const source = (params.get('source') as OrderSource | null) ?? undefined
  const page = Number(params.get('page') ?? 1)
  const q = { search: debounced, status, source, page, pageSize: 20 }
  const { data, isLoading, isError, refetch } = useAdminQuery(['orders', q], (r) => r.listOrders(q))

  const setParam = (k: string, v?: string) => {
    const n = new URLSearchParams(params)
    if (v) n.set(k, v)
    else n.delete(k)
    n.delete('page')
    setParams(n)
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const orders = await (await getAdmin()).exportOrders({ search: debounced, status, source })
      downloadCsv(`${t('orders.exportName')}-${new Date().toISOString().slice(0, 10)}.csv`, [
        [
          'Référence',
          'Date',
          'Source',
          'Statut',
          'Client',
          'Téléphone',
          'Ville',
          'Adresse',
          'Réception',
          'Paiement',
          'Articles',
          'Sous-total',
          'Livraison',
          'Total',
        ],
        ...orders.map((o) => [
          o.reference,
          o.createdAt,
          o.source,
          tc(`status.${o.status}`),
          o.customerName,
          o.customerPhone,
          o.city,
          o.address,
          o.deliveryMethod,
          o.paymentMethod,
          o.items.map((i) => `${i.quantity}x ${i.productName.fr} (${i.sku})`).join(' | '),
          o.subtotal,
          o.deliveryFee,
          o.total,
        ]),
      ])
    } finally {
      setExporting(false)
    }
  }

  return (
    <AdminPage
      title={t('orders.title')}
      subtitle={data ? t('orders.count', { count: data.total }) : undefined}
      actions={
        <Button variant="outline" onClick={exportCsv} disabled={exporting}>
          <DownloadIcon /> {t('actions.export')}
        </Button>
      }
    >
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-3">
          <AdminSearch value={search} onChange={setSearch} />
          <NativeSelect
            className="h-10"
            value={status ?? ''}
            onChange={(e) => setParam('statut', e.target.value)}
            aria-label={t('common.status')}
          >
            <option value="">{t('orders.filters.allStatuses')}</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {tc(`status.${s}`)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="h-10"
            value={source ?? ''}
            onChange={(e) => setParam('source', e.target.value)}
            aria-label={t('orders.source')}
          >
            <option value="">{t('orders.filters.allSources')}</option>
            <option value="website">{t('orders.sources.website')}</option>
            <option value="whatsapp">{t('orders.sources.whatsapp')}</option>
          </NativeSelect>
        </div>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-96" />
        ) : !data?.items.length ? (
          <EmptyState icon={ShoppingCartIcon} title={t('common.empty')} text={t('common.noResults')} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>{t('orders.reference')}</TH>
                <TH>{t('common.date')}</TH>
                <TH>{t('orders.customer')}</TH>
                <TH>{t('orders.source')}</TH>
                <TH>{t('common.status')}</TH>
                <TH className="text-end">{t('orders.total')}</TH>
              </TR>
            </THead>
            <TBody>
              {data.items.map((o) => (
                <TR key={o.id}>
                  <TD>
                    <Link
                      to={`/admin/commandes/${o.id}`}
                      className="text-primary font-semibold hover:underline"
                      dir="ltr"
                    >
                      {o.reference}
                    </Link>
                  </TD>
                  <TD className="text-muted-foreground whitespace-nowrap">
                    {formatDate(o.createdAt, locale, true)}
                  </TD>
                  <TD>
                    <span className="block font-medium">{o.customerName}</span>
                    <span className="text-muted-foreground text-xs" dir="ltr">
                      {formatMoroccanPhone(o.customerPhone)} · {o.city}
                    </span>
                  </TD>
                  <TD>
                    {o.source === 'whatsapp' ? (
                      <Badge variant="success">
                        <WhatsAppIcon /> {t('orders.sources.whatsapp')}
                      </Badge>
                    ) : (
                      <Badge variant="default">{t('orders.sources.website')}</Badge>
                    )}
                  </TD>
                  <TD>
                    <Badge variant={STATUS_TONE[o.status]}>{tc(`status.${o.status}`)}</Badge>
                  </TD>
                  <TD className="text-end font-semibold whitespace-nowrap tabular-nums">
                    {formatPrice(o.total, locale)}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
        {data && (
          <Pager
            page={data.page}
            pageCount={data.pageCount}
            onChange={(p) =>
              setParams((prev) => {
                const n = new URLSearchParams(prev)
                n.set('page', String(p))
                return n
              })
            }
          />
        )}
      </Panel>
    </AdminPage>
  )
}
