import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/feedback'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { isPurchasable } from '@/lib/pricing'
import { cn } from '@/lib/utils'
import type { Brand, Product } from '@/types/domain'
import {
  AddToCartButton,
  CompareButton,
  DiscountBadge,
  FavoriteButton,
  Price,
  StockBadge,
} from './product-bits'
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
  const href = `/produit/${product.slug}`

  return (
    <article
      className={cn(
        'storefront-product group bg-card relative flex h-full min-w-0 flex-col rounded-2xl border p-2 transition-[transform,box-shadow,border-color] duration-200 sm:p-2.5',
        className,
      )}
    >
      <div className="storefront-product-media relative aspect-[4/3] overflow-hidden rounded-xl">
        <Link to={href} tabIndex={-1} aria-hidden className="block h-full w-full">
          <ProductImage
            src={product.images[0]?.url}
            alt={tr(product.images[0]?.alt, locale) || name}
            priority={priority}
            className="scale-90 transition-transform duration-300 group-hover:scale-[0.95]"
          />
        </Link>
        <div className="pointer-events-none absolute start-2.5 top-2.5 flex flex-col items-start gap-1.5">
          <DiscountBadge product={product} className="rounded-full px-2.5 tabular-nums" />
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
        <div className="absolute end-1 top-1 z-10 flex flex-col gap-1 sm:end-2 sm:top-2">
          <FavoriteButton product={product} className="size-11 border sm:size-10" />
          <CompareButton product={product} className="size-11 border sm:size-10" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-1.5 pt-3 pb-1.5 sm:px-3 sm:pt-4 sm:pb-3">
        {brand && (
          <span className="text-muted-foreground text-[0.7rem] font-semibold tracking-wider uppercase">
            {brand.name}
          </span>
        )}
        <h3 className="line-clamp-2 min-h-[2.7em] text-sm leading-snug font-bold sm:text-base">
          <Link
            to={href}
            className="hover:text-primary after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
            aria-label={t('product.viewProduct', { name })}
          >
            {name}
          </Link>
        </h3>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-x-1 gap-y-2 border-t pt-2.5">
          <div className="min-w-0">
            <Price product={product} size="md" />
            <StockBadge product={product} className="mt-1.5 rounded-full" />
          </div>
          {isPurchasable(product) && (
            <AddToCartButton
              product={product}
              size="icon"
              compact
              className="relative z-10 ms-auto rounded-xl"
            />
          )}
        </div>
      </div>
    </article>
  )
})

export function ProductCardSkeleton() {
  return (
    <div className="border-border/70 bg-card h-full overflow-hidden rounded-2xl border p-2 sm:p-2.5">
      <Skeleton className="aspect-[4/3] rounded-xl" />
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
