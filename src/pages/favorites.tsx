import { HeartIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { PageHeader } from '@/components/layout/page-parts'
import { ProductGrid } from '@/components/product/product-card'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/feedback'
import { favorites, useFavoriteIds } from '@/features/lists/lists-store'
import { useBrands, useProductsByIds } from '@/hooks/queries'

export default function FavoritesPage() {
  const { t } = useTranslation()
  const ids = useFavoriteIds()
  const { data, isLoading } = useProductsByIds(ids)
  const { data: brands } = useBrands()
  // Keep the user's order (most recent first) and drop products that no longer exist.
  const products = ids.map((id) => data?.find((p) => p.id === id)).filter((p) => p !== undefined)

  return (
    <>
      <Seo title={t('favorites.title')} noindex />
      <PageHeader
        title={t('favorites.title')}
        subtitle={ids.length ? t('favorites.localNotice') : undefined}
        crumbs={[{ label: t('favorites.title') }]}
        actions={
          ids.length > 0 && (
            <Button variant="outline" size="sm" onClick={favorites.clear}>
              {t('favorites.clear')}
            </Button>
          )
        }
      />
      <div className="container-page">
        {ids.length === 0 ? (
          <EmptyState
            icon={HeartIcon}
            title={t('favorites.empty')}
            text={t('favorites.emptyText')}
            action={
              <Button asChild size="lg">
                <Link to="/boutique">{t('cart.startShopping')}</Link>
              </Button>
            }
          />
        ) : (
          <ProductGrid
            products={isLoading ? undefined : products}
            brands={brands}
            loading={isLoading}
            skeletonCount={Math.min(ids.length, 8)}
          />
        )}
      </div>
    </>
  )
}
