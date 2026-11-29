import {
  FlaskConicalIcon,
  InfoIcon,
  PackageSearchIcon,
  Share2Icon,
  ShieldCheckIcon,
  TruckIcon,
  ZapIcon,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { ProductRail } from '@/components/home/sections'
import { Breadcrumbs, breadcrumbJsonLd, type Crumb } from '@/components/layout/page-parts'
import {
  AddToCartButton,
  CompareButton,
  DiscountBadge,
  FavoriteButton,
  Price,
  QuantityInput,
  StockBadge,
} from '@/components/product/product-bits'
import { ProductGallery } from '@/components/product/product-gallery'
import { Seo } from '@/components/seo'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback'
import { env } from '@/config/env'
import { cart } from '@/features/cart/cart-store'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useBrands, useCategories, useProduct } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { SafeMarkdown } from '@/lib/markdown'
import { effectivePrice, isPromoActive, isPurchasable, maxOrderable, stockState } from '@/lib/pricing'
import { buildProductMessage } from '@/lib/whatsapp'
import type { Product } from '@/types/domain'

function productJsonLd(p: Product, name: string, brand: string | undefined, url: string) {
  const price = effectivePrice(p)
  const state = stockState(p)
  const images = p.images.map((i) => i.url).filter((u) => !u.startsWith('art:'))
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    sku: p.sku,
    ...(images.length ? { image: images } : {}),
    ...(p.shortDescription ? { description: p.shortDescription.fr } : {}),
    ...(brand ? { brand: { '@type': 'Brand', name: brand } } : {}),
    itemCondition: `https://schema.org/${p.condition === 'new' ? 'NewCondition' : p.condition === 'used' ? 'UsedCondition' : 'RefurbishedCondition'}`,
    // No ratings/reviews: we never publish invented reviews.
    ...(price != null
      ? {
          offers: {
            '@type': 'Offer',
            url,
            priceCurrency: 'MAD',
            price,
            availability: `https://schema.org/${state === 'in_stock' || state === 'low_stock' ? 'InStock' : state === 'on_order' ? 'PreOrder' : 'OutOfStock'}`,
            ...(isPromoActive(p) && p.promoEndsAt ? { priceValidUntil: p.promoEndsAt.slice(0, 10) } : {}),
          },
        }
      : {}),
  }
}

export default function ProductPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation()
  const locale = useLocale()
  const navigate = useNavigate()
  const { data: product, isLoading, isError, refetch } = useProduct(slug)
  const { data: brands } = useBrands()
  const { data: categories } = useCategories()
  const wa = useWhatsApp()
  const [qty, setQty] = useState(1)

  if (isLoading) {
    return (
      <div className="container-page grid gap-8 py-8 lg:grid-cols-2">
        <Skeleton className="aspect-square rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    )
  }
  if (isError) return <ErrorState onRetry={() => void refetch()} className="container-page py-20" />
  if (!product) {
    return (
      <div className="container-page py-16">
        <Seo title={t('product.notFound')} noindex />
        <EmptyState
          icon={PackageSearchIcon}
          title={t('product.notFound')}
          text={t('product.notFoundText')}
          action={
            <Button asChild>
              <Link to="/boutique">{t('notFound.shop')}</Link>
            </Button>
          }
        />
      </div>
    )
  }

  const name = tr(product.name, locale)
  const brand = brands?.find((b) => b.id === product.brandId)
  const category = categories?.find((c) => c.id === product.categoryId)
  const max = maxOrderable(product, wa.settings.commerce.maxQuantityPerItem)
  const purchasable = isPurchasable(product)
  const price = effectivePrice(product)
  const url = `${env.siteUrl}/produit/${product.slug}`
  const savings = isPromoActive(product) && product.price != null && price != null ? product.price - price : 0
  const crumbs: Crumb[] = [
    { label: t('nav.shop'), to: '/boutique' },
    ...(category ? [{ label: tr(category.name, locale), to: `/categorie/${category.slug}` }] : []),
    { label: name },
  ]

  const whatsappUrl = wa.orderUrl(
    buildProductMessage(
      wa.settings,
      { name: product.name, sku: product.sku, price, quantity: qty, url },
      locale,
    ),
  )

  const share = async () => {
    const data = { title: name, text: t('product.shareText'), url }
    try {
      if (navigator.share) await navigator.share(data)
      else {
        await navigator.clipboard.writeText(url)
        toast.success(t('common.copied'))
      }
    } catch {
      /* user cancelled */
    }
  }

  const buyNow = () => {
    cart.add(product, qty, max)
    navigate('/commande')
  }

  const specs = [...product.specs].sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <>
      <Seo
        title={tr(product.seoTitle, locale) || name}
        description={tr(product.seoDescription, locale) || tr(product.shortDescription, locale)}
        image={product.images[0]?.url}
        type="product"
        jsonLd={[productJsonLd(product, name, brand?.name, url), breadcrumbJsonLd(crumbs, t('common.home'))]}
      />
      <div className="container-page pt-5 pb-28 lg:pb-6">
        <Breadcrumbs items={crumbs} className="mb-5" />
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <ProductGallery images={product.images} name={name} />

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              {brand && (
                <Link
                  to={`/boutique?marque=${brand.slug}`}
                  className="text-primary text-sm font-semibold tracking-wider uppercase hover:underline"
                >
                  {brand.name}
                </Link>
              )}
              <DiscountBadge product={product} />
              {product.isNewArrival && <Badge variant="navy">{t('product.new')}</Badge>}
              {product.isDemo && <Badge variant="warning">{t('product.demo')}</Badge>}
            </div>
            <h1 className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-balance sm:text-3xl">
              {name}
            </h1>
            {product.shortDescription && (
              <p className="text-muted-foreground mt-3">{tr(product.shortDescription, locale)}</p>
            )}

            <div className="border-border/70 bg-card shadow-soft mt-5 rounded-2xl border p-5">
              <Price product={product} size="lg" />
              {savings > 0 && (
                <p className="text-success mt-1 text-sm font-semibold">
                  {t('product.save', { amount: formatPrice(savings, locale) })}
                </p>
              )}
              <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                <dt className="text-muted-foreground">{t('product.sku')}</dt>
                <dd className="font-medium">{product.sku}</dd>
                <dt className="text-muted-foreground">{t('product.condition')}</dt>
                <dd className="font-medium">{t(`condition.${product.condition}`)}</dd>
                <dt className="text-muted-foreground">{t('filters.availability')}</dt>
                <dd>
                  <StockBadge product={product} />
                </dd>
                {product.warranty && (
                  <>
                    <dt className="text-muted-foreground">{t('product.warranty')}</dt>
                    <dd className="font-medium">{tr(product.warranty, locale)}</dd>
                  </>
                )}
              </dl>

              {purchasable ? (
                <div className="mt-5 hidden gap-3 lg:grid">
                  <div className="flex items-center gap-3">
                    <QuantityInput value={Math.min(qty, max)} max={max} onChange={setQty} />
                    <AddToCartButton product={product} quantity={qty} size="lg" className="flex-1" />
                  </div>
                  <Button size="lg" variant="navy" onClick={buyNow}>
                    <ZapIcon />
                    {t('product.buyNow')}
                  </Button>
                </div>
              ) : (
                <Alert tone="info" icon={InfoIcon} className="mt-5">
                  {t('product.unavailableHint')}
                </Alert>
              )}
              {wa.canOrderProduct && whatsappUrl && (
                <Button
                  size="lg"
                  variant="whatsapp"
                  className="mt-3 hidden w-full lg:flex"
                  onClick={() => wa.open(whatsappUrl)}
                >
                  <WhatsAppIcon className="size-5" />
                  {price == null ? t('product.askWhatsApp') : t('product.orderWhatsApp')}
                </Button>
              )}
              <div className="mt-3 flex gap-2">
                <FavoriteButton product={product} variant="full" className="flex-1" />
                <CompareButton product={product} variant="full" className="flex-1" />
                <Button variant="outline" size="lg" onClick={share} aria-label={t('common.share')}>
                  <Share2Icon />
                </Button>
              </div>
            </div>

            {product.isDemo && (
              <Alert tone="warning" icon={FlaskConicalIcon} className="mt-4">
                {t('product.demoNotice')}
              </Alert>
            )}
            <ul className="text-muted-foreground mt-5 grid gap-2 text-sm sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <TruckIcon className="text-primary size-4" /> {t('checkout.home_delivery')} ·{' '}
                {t('checkout.store_pickup')}
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheckIcon className="text-primary size-4" /> {t('home.heroPoint1')}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.3fr_1fr]">
          {product.description && (
            <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-6">
              <h2 className="mb-3 text-lg font-bold">{t('product.description')}</h2>
              <SafeMarkdown source={tr(product.description, locale)} />
            </section>
          )}
          {specs.length > 0 && (
            <section className="border-border/70 bg-card shadow-soft rounded-2xl border p-6">
              <h2 className="mb-3 text-lg font-bold">{t('product.specifications')}</h2>
              <table className="w-full text-sm">
                <tbody>
                  {specs.map((s) => (
                    <tr key={s.key} className="border-border/60 border-b last:border-0">
                      <th
                        scope="row"
                        className="text-muted-foreground w-2/5 py-2.5 pe-4 text-start align-top font-medium"
                      >
                        {tr(s.label, locale)}
                      </th>
                      <td className="py-2.5 font-medium">{s.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </div>
      </div>

      {category && (
        <ProductRail
          title={t('product.related')}
          query={{ categorySlug: category.slug, sort: 'popular' }}
          filter={(p) => p.id !== product.id}
          href={`/categorie/${category.slug}`}
        />
      )}

      {/* Sticky mobile actions (above the bottom navigation). */}
      <div className="storefront-product-actions fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t p-3 backdrop-blur-xl lg:hidden">
        <div className="flex items-center gap-2">
          {purchasable ? (
            <>
              <QuantityInput value={Math.min(qty, max)} max={max} onChange={setQty} size="sm" />
              <AddToCartButton
                product={product}
                quantity={qty}
                className="min-h-11 min-w-0 flex-1 px-2 text-center leading-tight whitespace-normal"
              />
            </>
          ) : (
            <span className="flex-1 truncate text-sm font-semibold">
              {price == null ? t('product.priceOnRequest') : t(`stock.${stockState(product)}`)}
            </span>
          )}
          {wa.canOrderProduct && whatsappUrl && (
            <Button
              variant="whatsapp"
              size="icon"
              onClick={() => wa.open(whatsappUrl)}
              aria-label={t('product.orderWhatsApp')}
            >
              <WhatsAppIcon className="size-5" />
            </Button>
          )}
        </div>
      </div>
    </>
  )
}
