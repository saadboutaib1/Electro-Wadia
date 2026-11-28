import { ImageIcon, PercentIcon, PlusIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ProductImage } from '@/components/product/product-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { Input, NativeSelect } from '@/components/ui/input'
import { useLocale } from '@/i18n'
import { formatDate, formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { discountPercent, money } from '@/lib/pricing'
import type { AdminProduct } from '@/types/domain'
import { AdminPage, Panel } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

function promoState(p: AdminProduct): 'active' | 'scheduled' | 'expired' {
  const now = Date.now()
  if (p.promoStartsAt && +new Date(p.promoStartsAt) > now) return 'scheduled'
  if (p.promoEndsAt && +new Date(p.promoEndsAt) < now) return 'expired'
  return 'active'
}

const toDate = (iso: string | null) => (iso ? iso.slice(0, 10) : '')
const fromDate = (v: string, end = false) =>
  v ? new Date(`${v}T${end ? '23:59:59' : '00:00:00'}`).toISOString() : null

function PromoRow({ p }: { p: AdminProduct }) {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const [percent, setPercent] = useState('')
  const save = useAdminMutation((r, v: AdminProduct) => {
    const { createdAt: _c, updatedAt: _u, salesCount: _s, isDemo: _d, ...rest } = v
    return r.saveProduct(rest)
  })
  const state = promoState(p)
  const update = (patch: Partial<AdminProduct>) => save.mutate({ ...p, ...patch })
  const pct = discountPercent(p)

  return (
    <li className="grid gap-3 py-4 lg:grid-cols-[1.4fr_2fr_auto] lg:items-center">
      <Link to={`/admin/produits/${p.id}`} className="flex items-center gap-3">
        <span className="bg-muted/40 size-12 shrink-0 overflow-hidden rounded-lg border">
          <ProductImage src={p.images[0]?.url} alt="" />
        </span>
        <span className="min-w-0">
          <span className="line-clamp-1 font-semibold">{tr(p.name, locale)}</span>
          <span className="text-muted-foreground text-xs">
            {formatPrice(p.price ?? 0, locale)}{' '}
            {pct != null && (
              <Badge variant="promo" className="ms-1">
                -{pct}%
              </Badge>
            )}
          </span>
        </span>
      </Link>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Input
          type="number"
          min={0}
          aria-label={t('products.promoPrice')}
          defaultValue={p.promoPrice ?? ''}
          onBlur={(e) =>
            Number(e.target.value) !== p.promoPrice &&
            e.target.value &&
            update({ promoPrice: Number(e.target.value) })
          }
          className="h-10"
        />
        <div className="flex gap-1">
          <Input
            inputMode="numeric"
            placeholder="%"
            aria-label={t('promotions.percent')}
            value={percent}
            onChange={(e) => setPercent(e.target.value.replace(/\D/g, '').slice(0, 2))}
            className="h-10"
          />
          <Button
            size="icon-sm"
            variant="soft"
            className="h-10 w-10 shrink-0"
            disabled={!percent || !p.price}
            onClick={() => {
              update({ promoPrice: money((p.price as number) * (1 - Number(percent) / 100)) })
              setPercent('')
            }}
            aria-label={t('promotions.applyPercent')}
          >
            <PercentIcon className="size-4" />
          </Button>
        </div>
        <Input
          type="date"
          aria-label={t('products.promoStart')}
          defaultValue={toDate(p.promoStartsAt)}
          onBlur={(e) => update({ promoStartsAt: fromDate(e.target.value) })}
          className="h-10"
        />
        <Input
          type="date"
          aria-label={t('products.promoEnd')}
          defaultValue={toDate(p.promoEndsAt)}
          onBlur={(e) => update({ promoEndsAt: fromDate(e.target.value, true) })}
          className="h-10"
        />
      </div>
      <div className="flex items-center gap-2">
        <Badge variant={state === 'active' ? 'success' : state === 'scheduled' ? 'cyan' : 'muted'}>
          {t(`promotions.${state}`)}
        </Badge>
        {p.promoEndsAt && (
          <span className="text-muted-foreground text-xs">{formatDate(p.promoEndsAt, locale)}</span>
        )}
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-destructive"
          onClick={() => update({ promoPrice: null, promoStartsAt: null, promoEndsAt: null })}
          aria-label={t('promotions.remove')}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
    </li>
  )
}

export default function PromotionsPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const { data, isLoading, isError, refetch } = useAdminQuery(['products', 'all-for-promos'], (r) =>
    r.listProducts({ status: 'published', pageSize: 500 }),
  )
  const [adding, setAdding] = useState('')
  const save = useAdminMutation((r, v: AdminProduct) => {
    const { createdAt: _c, updatedAt: _u, salesCount: _s, isDemo: _d, ...rest } = v
    return r.saveProduct(rest)
  })
  const all = data?.items ?? []
  const promos = all.filter((p) => p.promoPrice != null)
  const candidates = all.filter((p) => p.promoPrice == null && p.price != null && !p.priceOnRequest)

  return (
    <AdminPage
      title={t('promotions.title')}
      subtitle={t('promotions.subtitle')}
      actions={
        <Button variant="outline" asChild>
          <Link to="/admin/accueil">
            <ImageIcon /> {t('promotions.banners')}
          </Link>
        </Button>
      }
    >
      <Panel>
        <div className="mb-4 flex flex-wrap gap-2">
          <NativeSelect
            className="h-10 min-w-72"
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            aria-label={t('promotions.choose')}
          >
            <option value="">{t('promotions.choose')}</option>
            {candidates.map((p) => (
              <option key={p.id} value={p.id}>
                {tr(p.name, locale)} — {formatPrice(p.price ?? 0, locale)}
              </option>
            ))}
          </NativeSelect>
          <Button
            disabled={!adding}
            onClick={() => {
              const p = all.find((x) => x.id === adding)
              if (p?.price) save.mutate({ ...p, promoPrice: money(p.price * 0.9) })
              setAdding('')
            }}
          >
            <PlusIcon /> {t('promotions.addPromo')}
          </Button>
        </div>
        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <Skeleton className="h-64" />
        ) : promos.length === 0 ? (
          <EmptyState icon={PercentIcon} title={t('promotions.none')} />
        ) : (
          <ul className="divide-y">
            {promos.map((p) => (
              <PromoRow key={`${p.id}-${p.updatedAt}`} p={p} />
            ))}
          </ul>
        )}
      </Panel>
    </AdminPage>
  )
}
