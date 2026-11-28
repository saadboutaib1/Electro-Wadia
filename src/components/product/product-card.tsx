import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/feedback'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { isPurchasable, stockState } from '@/lib/pricing'
import { cn } from '@/lib/utils'
import type { Brand, Product } from '@/types/domain'
import { AddToCartButton, CompareButton, DiscountBadge, FavoriteButton, Price } from './product-bits'
import { ProductImage } from './product-image'

interface Props {
  product: Product
  brand?: Brand | null
  priority?: boolean
  className?: string
}

export const ProductCard = memo(function ProductCard({ product, brand, priority, className }: Props) {
  const { t } = useTranslation()
  const locale = useLocale()
  const name = tr(product.name, locale)
  const state = stockState(product)
  const href = `/produit/${product.slug}`

  return (
    <article
      className={cn(
        'group border-border/70 bg-card shadow-soft hover:border-primary/30 hover:shadow-lift relative flex flex-col overflow-hidden rounded-2xl border transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-1',
        className,
      )}
    >
      <div className="bg-muted/40 relative aspect-[4/3] overflow-hidden">
        <Link to={href} tabIndex={-1} aria-hidden className="block h-full w-full">
          <ProductImage
            src={product.images[0]?.url}
            alt={tr(product.images[0]?.alt, locale) || name}
            priority={priority}
            className="transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </Link>
        <div className="pointer-events-none absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5">
          <DiscountBadge product={product} />
          {product.isNewArrival && <Badge variant="navy">{t('product.new')}</Badge>}
          {product.condition !== 'new' && (
            <Badge variant="cyan" className="bg-card/95 shadow-sm">
              {t(`condition.${product.condition}`)}
            </Badge>
          )}
          {product.isDemo && (
            <Badge variant="outline" className="bg-card/90 text-[0.65rem]">
              {t('product.demo')}
            </Badge>
          )}
        </div>
        <div className="absolute end-2.5 top-2.5 z-10 flex flex-col gap-1.5 transition sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
          <FavoriteButton product={product} />
          <CompareButton product={product} />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        {brand && (
          <span className="text-muted-foreground text-[0.7rem] font-semibold tracking-wider uppercase">
            {brand.name}
          </span>
        )}
        <h3 className="line-clamp-2 min-h-[2.6em] text-sm leading-snug font-semibold sm:text-[0.95rem]">
          <Link
            to={href}
            className="hover:text-primary after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            aria-label={t('product.viewProduct', { name })}
          >
            {name}
          </Link>
        </h3>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <Price product={product} size="md" />
            <span
              className={cn(
                'mt-1 block text-xs font-medium',
                state === 'in_stock'
                  ? 'text-success'
                  : state === 'low_stock'
                    ? 'text-warning'
                    : 'text-muted-foreground',
              )}
            >
              {state === 'low_stock' ? t('stock.low_stock', { count: product.stock }) : t(`stock.${state}`)}
            </span>
          </div>
          {isPurchasable(product) && (
            <AddToCartButton product={product} size="icon-sm" compact className="relative z-10 rounded-xl" />
          )}
        </div>
      </div>
    </article>
  )
})

export function ProductCardSkeleton() {
  return (
    <div className="border-border/70 bg-card overflow-hidden rounded-2xl border">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-2.5 p-4">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-3 h-6 w-24" />
      </div>
    </div>
  )
}

export function ProductGrid({
  products,
  brands,
  loading,
  skeletonCount = 8,
  className,
}: {
  products: Product[] | undefined
  brands?: Brand[]
  loading?: boolean
  skeletonCount?: number
  className?: string
}) {
  const brandMap = new Map((brands ?? []).map((b) => [b.id, b]))
  return (
    <div className={cn('grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4', className)}>
      {loading && !products
        ? Array.from({ length: skeletonCount }, (_, i) => <ProductCardSkeleton key={i} />)
        : products?.map((p, i) => (
            <ProductCard key={p.id} product={p} brand={brandMap.get(p.brandId ?? '')} priority={i < 4} />
          ))}
    </div>
  )
}
