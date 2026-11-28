import {
  CheckIcon,
  GitCompareArrowsIcon,
  HeartIcon,
  MinusIcon,
  PlusIcon,
  ShoppingCartIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, type ButtonProps } from '@/components/ui/button'
import { cart } from '@/features/cart/cart-store'
import { compare, favorites, MAX_COMPARE, useIsCompared, useIsFavorite } from '@/features/lists/lists-store'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { discountPercent, effectivePrice, isPromoActive, maxOrderable, stockState } from '@/lib/pricing'
import { cn } from '@/lib/utils'
import type { Product } from '@/types/domain'

export function Price({
  product,
  size = 'md',
  className,
}: {
  product: Product
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const { t } = useTranslation()
  const locale = useLocale()
  const price = effectivePrice(product)
  const promo = isPromoActive(product)
  const sizes = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }
  if (price == null) {
    return (
      <span className={cn('text-warning font-bold', size === 'lg' ? 'text-xl' : 'text-sm', className)}>
        {t('product.priceOnRequest')}
      </span>
    )
  }
  return (
    <span className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span
        className={cn(
          'font-extrabold tracking-tight tabular-nums',
          sizes[size],
          promo ? 'text-warning' : 'text-foreground',
        )}
      >
        {formatPrice(price, locale)}
      </span>
      {promo && product.price != null && (
        <span
          className={cn(
            'text-muted-foreground tabular-nums line-through',
            size === 'lg' ? 'text-base' : 'text-xs',
          )}
        >
          {formatPrice(product.price, locale)}
        </span>
      )}
    </span>
  )
}

export function DiscountBadge({ product, className }: { product: Product; className?: string }) {
  const { t } = useTranslation()
  const pct = discountPercent(product)
  if (!pct || pct < 1) return null
  return (
    <Badge variant="promo" className={cn('shadow-sm', className)}>
      {t('product.discount', { value: pct })}
    </Badge>
  )
}

export function StockBadge({ product, className }: { product: Product; className?: string }) {
  const { t } = useTranslation()
  const state = stockState(product)
  const tone = {
    in_stock: 'success',
    low_stock: 'warning',
    out_of_stock: 'danger',
    on_order: 'cyan',
    unavailable: 'muted',
  } as const
  return (
    <Badge variant={tone[state]} className={className}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {state === 'low_stock' ? t('stock.low_stock', { count: product.stock }) : t(`stock.${state}`)}
    </Badge>
  )
}

export function QuantityInput({
  value,
  onChange,
  max,
  min = 1,
  size = 'md',
  label,
}: {
  value: number
  onChange: (v: number) => void
  max: number
  min?: number
  size?: 'sm' | 'md'
  label?: string
}) {
  const { t } = useTranslation()
  const btn = size === 'sm' ? 'size-8' : 'size-11'
  return (
    <div
      className="border-input bg-card inline-flex items-center rounded-xl border"
      role="group"
      aria-label={label ?? t('product.quantity')}
    >
      <button
        type="button"
        className={cn(
          'text-muted-foreground hover:bg-muted hover:text-foreground grid place-items-center rounded-s-xl transition disabled:opacity-40',
          btn,
        )}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        aria-label={t('product.decrease')}
      >
        <MinusIcon className="size-4" />
      </button>
      <output
        aria-live="polite"
        className={cn('min-w-9 text-center font-semibold tabular-nums', size === 'sm' ? 'text-sm' : '')}
      >
        {value}
      </output>
      <button
        type="button"
        className={cn(
          'text-muted-foreground hover:bg-muted hover:text-foreground grid place-items-center rounded-e-xl transition disabled:opacity-40',
          btn,
        )}
        onClick={() => (value >= max ? toast.info(t('product.maxReached')) : onChange(value + 1))}
        disabled={max <= 0}
        aria-label={t('product.increase')}
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}

export function FavoriteButton({
  product,
  className,
  variant = 'icon',
}: {
  product: Product
  className?: string
  variant?: 'icon' | 'full'
}) {
  const { t } = useTranslation()
  const active = useIsFavorite(product.id)
  const [pop, setPop] = useState(false)
  const onClick = () => {
    const added = favorites.toggle(product.id)
    setPop(true)
    toast.success(added ? t('favorites.added') : t('favorites.removed'))
  }
  const label = active ? t('product.removeFavorite') : t('product.addFavorite')
  if (variant === 'full') {
    return (
      <Button variant="outline" size="lg" onClick={onClick} aria-pressed={active} className={className}>
        <HeartIcon
          className={cn(active && 'fill-destructive text-destructive', pop && 'animate-pop')}
          onAnimationEnd={() => setPop(false)}
        />
        <span className="sr-only sm:not-sr-only">{label}</span>
      </Button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        'bg-card/90 text-muted-foreground hover:text-destructive grid size-9 place-items-center rounded-full shadow-sm backdrop-blur transition hover:scale-110',
        className,
      )}
    >
      <HeartIcon
        className={cn('size-[18px]', active && 'fill-destructive text-destructive', pop && 'animate-pop')}
        onAnimationEnd={() => setPop(false)}
      />
    </button>
  )
}

export function CompareButton({
  product,
  className,
  variant = 'icon',
}: {
  product: Product
  className?: string
  variant?: 'icon' | 'full'
}) {
  const { t } = useTranslation()
  const active = useIsCompared(product.id)
  const onClick = () => {
    const res = compare.toggle(product.id)
    if (res === 'full') toast.warning(t('product.compareFull', { max: MAX_COMPARE }))
    else if (res === 'added') toast.success(t('product.addedCompare'))
  }
  const label = active ? t('product.removeCompare') : t('product.addCompare')
  if (variant === 'full') {
    return (
      <Button
        variant="outline"
        size="lg"
        onClick={onClick}
        aria-pressed={active}
        className={cn(active && 'border-primary text-primary', className)}
      >
        <GitCompareArrowsIcon />
        <span className="sr-only sm:not-sr-only">{label}</span>
      </Button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      title={label}
      className={cn(
        'bg-card/90 text-muted-foreground hover:text-primary grid size-9 place-items-center rounded-full shadow-sm backdrop-blur transition hover:scale-110',
        active && 'text-primary',
        className,
      )}
    >
      <GitCompareArrowsIcon className="size-[18px]" />
    </button>
  )
}

/** Add-to-cart with stock enforcement, toast and a short "added ✓" confirmation state. */
export function AddToCartButton({
  product,
  quantity = 1,
  className,
  size = 'md',
  compact = false,
  onAdded,
  ...rest
}: { product: Product; quantity?: number; compact?: boolean; onAdded?: () => void } & Omit<
  ButtonProps,
  'onClick'
>) {
  const { t } = useTranslation()
  const locale = useLocale()
  const settings = useSiteSettings()
  const [added, setAdded] = useState(false)
  const max = maxOrderable(product, settings.commerce.maxQuantityPerItem)
  const disabled = max <= 0

  const onClick = () => {
    cart.add(product, quantity, max)
    setAdded(true)
    setTimeout(() => setAdded(false), 1400)
    toast.success(t('product.addedToCart', { name: tr(product.name, locale) }))
    onAdded?.()
  }

  return (
    <Button
      size={size}
      onClick={onClick}
      disabled={disabled}
      className={cn(added && 'bg-success', className)}
      {...rest}
    >
      {added ? <CheckIcon className="animate-pop" /> : <ShoppingCartIcon />}
      {compact ? (
        <span className="sr-only">{t('product.addToCart')}</span>
      ) : (
        <span>{added ? t('product.added') : t('product.addToCart')}</span>
      )}
    </Button>
  )
}
