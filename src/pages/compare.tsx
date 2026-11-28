import { GitCompareArrowsIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-parts'
import { AddToCartButton, Price, StockBadge } from '@/components/product/product-bits'
import { ProductImage } from '@/components/product/product-image'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/controls'
import { EmptyState, Skeleton } from '@/components/ui/feedback'
import { Label } from '@/components/ui/input'
import { compare, MAX_COMPARE, useCompareIds } from '@/features/lists/lists-store'
import { useBrands, useCategories, useProductsByIds } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { isPurchasable } from '@/lib/pricing'
import { specFieldsFor } from '@/lib/spec-templates'
import { cn } from '@/lib/utils'
import type { LocalizedText } from '@/types/domain'

export default function ComparePage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const ids = useCompareIds()
  const [highlight, setHighlight] = useState(true)
  const { data, isLoading } = useProductsByIds(ids)
  const { data: brands } = useBrands()
  const { data: categories } = useCategories()
  const products = ids.map((id) => data?.find((p) => p.id === id)).filter((p) => p !== undefined)

  // Rows: comparable template fields first (in template order), then any other spec present.
  const rows: { key: string; label: LocalizedText }[] = []
  const seen = new Set<string>()
  for (const p of products) {
    const template = categories?.find((c) => c.id === p.categoryId)?.specTemplate ?? 'generic'
    for (const f of specFieldsFor(template)) {
      if (f.comparable && !seen.has(f.key) && products.some((x) => x.specs.some((s) => s.key === f.key))) {
        seen.add(f.key)
        rows.push({ key: f.key, label: f.label })
      }
    }
  }
  for (const p of products) {
    for (const s of p.specs) {
      if (seen.has(s.key)) continue
      seen.add(s.key)
      rows.push({ key: s.key, label: s.label })
    }
  }

  const valueOf = (pid: string, key: string) =>
    products.find((p) => p.id === pid)?.specs.find((s) => s.key === key)?.value ?? '—'
  const differs = (key: string) => new Set(products.map((p) => valueOf(p.id, key))).size > 1

  return (
    <>
      <Seo title={t('compare.title')} noindex />
      <PageHeader
        title={t('compare.title')}
        subtitle={t('compare.subtitle', { max: MAX_COMPARE })}
        crumbs={[{ label: t('compare.title') }]}
        actions={
          products.length > 0 && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Switch id="highlight" checked={highlight} onCheckedChange={setHighlight} />
                <Label htmlFor="highlight">{t('compare.highlight')}</Label>
              </div>
              <Button variant="outline" size="sm" onClick={compare.clear}>
                {t('compare.clear')}
              </Button>
            </div>
          )
        }
      />
      <div className="container-page">
        {ids.length === 0 ? (
          <EmptyState
            icon={GitCompareArrowsIcon}
            title={t('compare.empty')}
            text={t('compare.emptyText')}
            action={
              <Button asChild size="lg">
                <Link to="/boutique">{t('cart.startShopping')}</Link>
              </Button>
            }
          />
        ) : isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <div className="border-border/70 bg-card shadow-soft overflow-x-auto rounded-2xl border">
            <table className="w-full min-w-[640px] table-fixed text-sm">
              <thead>
                <tr>
                  <th className="w-40 p-4" />
                  {products.map((p) => (
                    <th key={p.id} className="p-4 align-top font-normal">
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => compare.remove(p.id)}
                          className="bg-muted text-muted-foreground hover:bg-destructive absolute -end-1 -top-1 z-10 grid size-7 place-items-center rounded-full hover:text-white"
                          aria-label={`${t('compare.remove')} ${tr(p.name, locale)}`}
                        >
                          <XIcon className="size-3.5" />
                        </button>
                        <Link to={`/produit/${p.slug}`} className="block">
                          <div className="bg-muted/40 aspect-[4/3] overflow-hidden rounded-xl">
                            <ProductImage src={p.images[0]?.url} alt={tr(p.name, locale)} />
                          </div>
                          <p className="hover:text-primary mt-3 line-clamp-2 text-start font-semibold">
                            {tr(p.name, locale)}
                          </p>
                        </Link>
                        <p className="text-muted-foreground mt-1 text-start text-xs">
                          {brands?.find((b) => b.id === p.brandId)?.name}
                        </p>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t">
                  <th scope="row" className="text-muted-foreground p-4 text-start font-semibold">
                    {t('compare.price')}
                  </th>
                  {products.map((p) => (
                    <td key={p.id} className="p-4">
                      <Price product={p} />
                    </td>
                  ))}
                </tr>
                <tr className="border-t">
                  <th scope="row" className="text-muted-foreground p-4 text-start font-semibold">
                    {t('product.condition')}
                  </th>
                  {products.map((p) => (
                    <td
                      key={p.id}
                      className={cn(
                        'p-4',
                        highlight &&
                          new Set(products.map((x) => x.condition)).size > 1 &&
                          'bg-primary/5 font-semibold',
                      )}
                    >
                      {t(`condition.${p.condition}`)}
                    </td>
                  ))}
                </tr>
                <tr className="border-t">
                  <th scope="row" className="text-muted-foreground p-4 text-start font-semibold">
                    {t('filters.availability')}
                  </th>
                  {products.map((p) => (
                    <td key={p.id} className="p-4">
                      <StockBadge product={p} />
                    </td>
                  ))}
                </tr>
                {rows.map((r) => (
                  <tr key={r.key} className="border-t">
                    <th scope="row" className="text-muted-foreground p-4 text-start font-semibold">
                      {tr(r.label, locale)}
                    </th>
                    {products.map((p) => (
                      <td
                        key={p.id}
                        className={cn(
                          'p-4',
                          highlight && differs(r.key) && 'bg-primary/5 text-foreground font-semibold',
                        )}
                      >
                        {valueOf(p.id, r.key)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t">
                  <td />
                  {products.map((p) => (
                    <td key={p.id} className="p-4">
                      {isPurchasable(p) && <AddToCartButton product={p} size="sm" className="w-full" />}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
