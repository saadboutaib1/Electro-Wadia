import { ChevronLeftIcon, ChevronRightIcon, SearchXIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useParams, useSearchParams } from 'react-router'
import { breadcrumbJsonLd, PageHeader, type Crumb } from '@/components/layout/page-parts'
import { CatalogFilters } from '@/components/product/catalog-filters'
import { ProductGrid } from '@/components/product/product-card'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog'
import { EmptyState, ErrorState } from '@/components/ui/feedback'
import { NativeSelect } from '@/components/ui/input'
import { useBrands, useCategories, useFacets, useProducts } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { countActiveFilters, paramsFromQuery, queryFromParams } from '@/lib/catalog-url'
import { tr } from '@/lib/localized'
import type { ProductQuery, ProductSort } from '@/types/domain'
import NotFoundPage from './not-found'

type Mode = 'shop' | 'category' | 'search' | 'promotions' | 'new'
const SORTS: ProductSort[] = ['newest', 'popular', 'price_asc', 'price_desc', 'name']
const PAGE_SIZE = 24

export default function CatalogPage({ mode }: { mode: Mode }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { slug } = useParams()
  const [params, setParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const { data: categories, isLoading: catsLoading } = useCategories()
  const { data: brands } = useBrands()

  const urlQuery = useMemo(() => queryFromParams(params), [params])
  const category = mode === 'category' ? categories?.find((c) => c.slug === slug) : undefined
  const parent = category?.parentId ? categories?.find((c) => c.id === category.parentId) : undefined
  const subcategories = category ? (categories ?? []).filter((c) => c.parentId === category.id) : []

  const query: ProductQuery = {
    ...urlQuery,
    categorySlug: mode === 'category' ? slug : undefined,
    promoOnly: mode === 'promotions' ? true : urlQuery.promoOnly,
    newOnly: mode === 'new' ? true : undefined,
    pageSize: PAGE_SIZE,
  }
  const facetQuery: ProductQuery = { ...query, page: undefined, sort: undefined }
  const searchMissing = mode === 'search' && !query.search
  const products = useProducts(query, !searchMissing)
  const facets = useFacets(facetQuery)

  const update = (patch: Partial<ProductQuery>) => {
    const next = { ...urlQuery, ...patch, page: 'page' in patch ? patch.page : undefined }
    setParams(paramsFromQuery(next), { replace: false })
  }
  const reset = () =>
    setParams(query.search ? new URLSearchParams({ q: query.search }) : new URLSearchParams())

  if (mode === 'category' && !catsLoading && categories && !category) return <NotFoundPage />

  const titles: Record<Mode, { title: string; subtitle?: string }> = {
    shop: { title: t('catalog.title'), subtitle: t('catalog.subtitle') },
    category: {
      title: category ? tr(category.name, locale) : '…',
      subtitle: tr(category?.description, locale) || undefined,
    },
    search: {
      title: query.search ? t('catalog.searchTitle', { q: query.search }) : t('catalog.searchEmptyQuery'),
    },
    promotions: { title: t('catalog.promotionsTitle'), subtitle: t('catalog.promotionsSubtitle') },
    new: { title: t('catalog.newTitle'), subtitle: t('catalog.newSubtitle') },
  }
  const { title, subtitle } = titles[mode]
  const crumbs: Crumb[] =
    mode === 'category'
      ? [
          { label: t('nav.shop'), to: '/boutique' },
          ...(parent ? [{ label: tr(parent.name, locale), to: `/categorie/${parent.slug}` }] : []),
          { label: title },
        ]
      : mode === 'shop'
        ? [{ label: title }]
        : [{ label: t('nav.shop'), to: '/boutique' }, { label: title }]

  const active = countActiveFilters(urlQuery)
  const data = products.data
  const filters = (prefix: string) => (
    <CatalogFilters
      idPrefix={prefix}
      query={query}
      facets={facets.data}
      subcategories={subcategories}
      onChange={update}
    />
  )

  return (
    <>
      <Seo
        title={title}
        description={subtitle}
        noindex={mode === 'search'}
        jsonLd={breadcrumbJsonLd(crumbs, t('common.home'))}
      />
      <PageHeader title={title} subtitle={subtitle} crumbs={crumbs} />

      <div className="container-page grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block" aria-label={t('catalog.filters')}>
          <div className="border-border/70 bg-card shadow-soft sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-2xl border p-5">
            {filters('d')}
            {active > 0 && (
              <Button variant="outline" size="sm" className="mt-2 w-full" onClick={reset}>
                {t('catalog.resetFilters')}
              </Button>
            )}
          </div>
        </aside>

        <div className="min-w-0">
          {/* Keeps a logical heading outline (h1 → h2 → product h3) for screen readers. */}
          <h2 className="sr-only">{t('search.products')}</h2>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm" aria-live="polite">
              {data ? t('catalog.results', { count: data.total }) : ' '}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontalIcon />
                {t('catalog.filters')}
                {active > 0 && (
                  <span className="bg-primary text-primary-foreground grid size-5 place-items-center rounded-full text-[0.65rem]">
                    {active}
                  </span>
                )}
              </Button>
              <label className="sr-only" htmlFor="sort">
                {t('catalog.sortBy')}
              </label>
              <NativeSelect
                id="sort"
                className="h-9 w-auto min-w-44 text-sm"
                value={query.sort ?? 'newest'}
                onChange={(e) => update({ sort: e.target.value as ProductSort })}
              >
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`sort.${s}`)}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {products.isError ? (
            <ErrorState onRetry={() => void products.refetch()} />
          ) : searchMissing ? (
            <EmptyState icon={SearchXIcon} title={t('catalog.searchEmptyQuery')} />
          ) : data && data.items.length === 0 ? (
            <EmptyState
              icon={SearchXIcon}
              title={t('catalog.empty')}
              text={t('catalog.emptyText')}
              action={active > 0 && <Button onClick={reset}>{t('catalog.resetFilters')}</Button>}
            />
          ) : (
            <div
              className={products.isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}
            >
              <ProductGrid
                products={data?.items}
                brands={brands}
                loading={products.isLoading}
                skeletonCount={12}
                className="xl:grid-cols-3 2xl:grid-cols-4"
              />
            </div>
          )}

          {data && data.pageCount > 1 && (
            <nav
              aria-label={t('common.page', { page: data.page, count: data.pageCount })}
              className="mt-10 flex items-center justify-center gap-3"
            >
              <Button
                variant="outline"
                size="icon"
                disabled={data.page <= 1}
                onClick={() => (update({ page: data.page - 1 }), window.scrollTo({ top: 0 }))}
                aria-label={t('common.previous')}
              >
                <ChevronLeftIcon className="rtl:rotate-180" />
              </Button>
              <span className="text-sm font-medium tabular-nums">
                {t('common.page', { page: data.page, count: data.pageCount })}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={data.page >= data.pageCount}
                onClick={() => (update({ page: data.page + 1 }), window.scrollTo({ top: 0 }))}
                aria-label={t('common.next')}
              >
                <ChevronRightIcon className="rtl:rotate-180" />
              </Button>
            </nav>
          )}
        </div>
      </div>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom">
          <div className="border-b px-5 py-4">
            <SheetTitle>{t('catalog.filters')}</SheetTitle>
            <SheetDescription className="sr-only">{t('filters.activeFilters')}</SheetDescription>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{filters('m')}</div>
          <div className="pb-safe grid grid-cols-2 gap-3 border-t p-4">
            <Button variant="outline" onClick={reset}>
              {t('catalog.resetFilters')}
            </Button>
            <Button onClick={() => setFiltersOpen(false)}>
              {t('catalog.showResults')} {data ? `(${data.total})` : ''}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
