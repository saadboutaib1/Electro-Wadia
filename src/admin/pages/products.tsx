import { ArchiveIcon, CopyIcon, EyeIcon, EyeOffIcon, PencilIcon, PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ProductImage } from '@/components/product/product-image'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/controls'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { NativeSelect } from '@/components/ui/input'
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table'
import { useDebouncedValue } from '@/hooks/use-debounce'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { effectivePrice } from '@/lib/pricing'
import type { ProductStatus } from '@/types/domain'
import { AdminPage, AdminSearch, ConfirmButton, Pager, Panel } from '../admin-ui'
import { useAdminMutation, useAdminQuery } from '../use-admin'

const STATUS_TONE = { draft: 'muted', published: 'success', archived: 'outline' } as const

export default function ProductsPage() {
  const { t } = useTranslation('admin')
  const locale = useLocale()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const debounced = useDebouncedValue(search, 300)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const page = Number(params.get('page') ?? 1)
  const categoryId = params.get('categorie') ?? undefined
  const status = (params.get('statut') as ProductStatus | null) ?? undefined
  const stock = (params.get('stock') as 'low' | 'out' | null) ?? undefined

  const setParam = (k: string, v: string | undefined) => {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    next.delete('page')
    setParams(next)
    setSelected(new Set())
  }

  const { data: categories } = useAdminQuery(['categories'], (r) => r.listAllCategories())
  const { data, isLoading, isError, refetch } = useAdminQuery(
    ['products', { debounced, page, categoryId, status, stock }],
    (r) => r.listProducts({ search: debounced, page, pageSize: 20, categoryId, status, stock }),
  )
  const setStatus = useAdminMutation(
    (r, v: { ids: string[]; status: ProductStatus }) => r.setProductsStatus(v.ids, v.status),
    { onSuccess: () => setSelected(new Set()) },
  )
  const duplicate = useAdminMutation((r, id: string) => r.duplicateProduct(id), {
    success: t('products.duplicated'),
    onSuccess: (p) => navigate(`/admin/produits/${p.id}`),
  })

  const items = data?.items ?? []
  const allSelected = items.length > 0 && items.every((p) => selected.has(p.id))
  const toggle = (id: string, on: boolean) =>
    setSelected((s) => {
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })

  return (
    <AdminPage
      title={t('products.title')}
      subtitle={data ? t('products.count', { count: data.total }) : undefined}
      actions={
        <Button asChild>
          <Link to="/admin/produits/nouveau">
            <PlusIcon /> {t('products.new')}
          </Link>
        </Button>
      }
    >
      <Panel>
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <AdminSearch value={search} onChange={setSearch} />
          <NativeSelect
            className="h-10"
            value={categoryId ?? ''}
            onChange={(e) => setParam('categorie', e.target.value || undefined)}
            aria-label={t('products.category')}
          >
            <option value="">{t('products.filters.allCategories')}</option>
            {categories?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId ? '— ' : ''}
                {tr(c.name, locale)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="h-10"
            value={status ?? ''}
            onChange={(e) => setParam('statut', e.target.value || undefined)}
            aria-label={t('products.status')}
          >
            <option value="">{t('products.filters.allStatuses')}</option>
            {(['published', 'draft', 'archived'] as const).map((s) => (
              <option key={s} value={s}>
                {t(`products.statuses.${s}`)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="h-10"
            value={stock ?? ''}
            onChange={(e) => setParam('stock', e.target.value || undefined)}
            aria-label={t('products.stock')}
          >
            <option value="">
              {t('products.stock')} — {t('actions.all')}
            </option>
            <option value="low">{t('products.filters.lowStock')}</option>
            <option value="out">{t('products.filters.outOfStock')}</option>
          </NativeSelect>
        </div>

        {selected.size > 0 && (
          <div className="bg-primary/5 mb-4 flex flex-wrap items-center gap-2 rounded-xl p-2.5 text-sm">
            <span className="px-2 font-semibold">{t('actions.bulk', { count: selected.size })}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setStatus.mutate({ ids: [...selected], status: 'published' })}
            >
              <EyeIcon /> {t('products.bulkPublish')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setStatus.mutate({ ids: [...selected], status: 'draft' })}
            >
              <EyeOffIcon /> {t('products.bulkUnpublish')}
            </Button>
            <ConfirmButton
              size="sm"
              description={t('confirm.archive', { name: `${selected.size}` })}
              onConfirm={() => setStatus.mutate({ ids: [...selected], status: 'archived' })}
            >
              <ArchiveIcon /> {t('products.bulkArchive')}
            </ConfirmButton>
          </div>
        )}

        {isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState icon={PlusIcon} title={t('common.empty')} text={t('common.noResults')} />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH className="w-10">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(v) => setSelected(v ? new Set(items.map((p) => p.id)) : new Set())}
                    aria-label={t('actions.select')}
                  />
                </TH>
                <TH>{t('common.name')}</TH>
                <TH>{t('products.price')}</TH>
                <TH>{t('products.stock')}</TH>
                <TH>{t('products.status')}</TH>
                <TH className="text-end">{t('common.actions')}</TH>
              </TR>
            </THead>
            <TBody>
              {items.map((p) => {
                const price = effectivePrice(p)
                return (
                  <TR key={p.id} data-state={selected.has(p.id) ? 'selected' : undefined}>
                    <TD>
                      <Checkbox
                        checked={selected.has(p.id)}
                        onCheckedChange={(v) => toggle(p.id, v === true)}
                        aria-label={tr(p.name, locale)}
                      />
                    </TD>
                    <TD>
                      <Link to={`/admin/produits/${p.id}`} className="flex min-w-56 items-center gap-3">
                        <span className="bg-muted/40 size-12 shrink-0 overflow-hidden rounded-lg border">
                          <ProductImage src={p.images[0]?.url} alt="" />
                        </span>
                        <span className="min-w-0">
                          <span className="hover:text-primary line-clamp-1 font-semibold">
                            {tr(p.name, locale)}
                          </span>
                          <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
                            {p.sku}
                            {p.isDemo && (
                              <Badge variant="warning" className="px-1.5 py-0 text-[0.6rem]">
                                {t('products.demoBadge')}
                              </Badge>
                            )}
                          </span>
                        </span>
                      </Link>
                    </TD>
                    <TD className="whitespace-nowrap tabular-nums">
                      {price == null ? '—' : formatPrice(price, locale)}
                      {p.promoPrice != null && price === p.promoPrice && (
                        <Badge variant="promo" className="ms-1.5">
                          %
                        </Badge>
                      )}
                    </TD>
                    <TD>
                      <span
                        className={
                          p.stock <= 0
                            ? 'text-destructive font-semibold'
                            : p.stock <= p.lowStockThreshold
                              ? 'text-warning font-semibold'
                              : ''
                        }
                      >
                        {p.stock}
                      </span>
                    </TD>
                    <TD>
                      <Badge variant={STATUS_TONE[p.status]}>{t(`products.statuses.${p.status}`)}</Badge>
                    </TD>
                    <TD className="text-end whitespace-nowrap">
                      <Button size="icon-sm" variant="ghost" asChild aria-label={t('actions.edit')}>
                        <Link to={`/admin/produits/${p.id}`}>
                          <PencilIcon className="size-4" />
                        </Link>
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        onClick={() => duplicate.mutate(p.id)}
                        aria-label={t('actions.duplicate')}
                      >
                        <CopyIcon className="size-4" />
                      </Button>
                      {p.status !== 'archived' && (
                        <ConfirmButton
                          size="icon-sm"
                          description={t('confirm.archive', { name: tr(p.name, locale) })}
                          onConfirm={() => setStatus.mutate({ ids: [p.id], status: 'archived' })}
                          aria-label={t('actions.archive')}
                        >
                          <ArchiveIcon className="size-4" />
                        </ConfirmButton>
                      )}
                    </TD>
                  </TR>
                )
              })}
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
