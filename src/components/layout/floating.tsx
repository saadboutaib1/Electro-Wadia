import {
  FlaskConicalIcon,
  GitCompareArrowsIcon,
  HeartIcon,
  HouseIcon,
  ShoppingBagIcon,
  StoreIcon,
  WrenchIcon,
  XIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Button } from '@/components/ui/button'
import { isDemoMode } from '@/config/env'
import { useCartCount } from '@/features/cart/cart-store'
import { compare, useCompareIds, useFavoriteIds } from '@/features/lists/lists-store'
import { ui } from '@/features/ui/ui-store'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { isCatalogueRoute, isServicesRoute } from '@/lib/storefront-navigation'
import { cn } from '@/lib/utils'

/** Mobile app-like bottom navigation: Home, Shop, Favorites, Services, Cart. */
export function BottomNav() {
  const { t } = useTranslation()
  const count = useCartCount()
  const favs = useFavoriteIds().length
  const { pathname } = useLocation()
  const item =
    'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 py-1.5 text-center text-xs leading-tight font-medium transition-colors [&_svg]:shrink-0'
  const active = ({ isActive }: { isActive: boolean }) =>
    cn(item, isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground')
  const dot =
    'absolute top-1 start-1/2 ms-2 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.6rem] font-bold text-white'

  return (
    <nav
      aria-label={t('common.menu')}
      className="storefront-bottom-nav pb-safe fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur-xl lg:hidden"
    >
      <div className="flex h-16">
        <NavLink to="/" end className={active}>
          <HouseIcon className="size-[22px]" />
          {t('bottomNav.home')}
        </NavLink>
        <Link
          to="/boutique"
          aria-current={
            pathname === '/boutique' ? 'page' : isCatalogueRoute(pathname) ? 'location' : undefined
          }
          className={active({ isActive: isCatalogueRoute(pathname) })}
        >
          <StoreIcon className="size-[22px]" />
          {t('bottomNav.shop')}
        </Link>
        <NavLink to="/favoris" className={active}>
          <HeartIcon className="size-[22px]" />
          {favs > 0 && <span className={cn(dot, 'bg-destructive')}>{favs}</span>}
          {t('bottomNav.favorites')}
        </NavLink>
        <Link
          to="/services/reparation"
          aria-current={
            pathname === '/services/reparation' ? 'page' : isServicesRoute(pathname) ? 'location' : undefined
          }
          className={active({ isActive: isServicesRoute(pathname) })}
        >
          <WrenchIcon className="size-[22px]" />
          {t('bottomNav.services')}
        </Link>
        <button
          type="button"
          onClick={ui.openCart}
          className={cn(item, 'text-muted-foreground hover:text-foreground')}
          aria-label={t('header.openCart', { count })}
        >
          <ShoppingBagIcon className="size-[22px]" />
          {count > 0 && (
            <span key={count} className={cn(dot, 'bg-primary animate-pop')}>
              {count}
            </span>
          )}
          {t('bottomNav.cart')}
        </button>
      </div>
    </nav>
  )
}

export function WhatsAppFloat() {
  const { t } = useTranslation()
  const wa = useWhatsApp()
  const { pathname } = useLocation()
  if (!wa.showFloating || !wa.contactUrl || pathname.startsWith('/commande')) return null
  return (
    <a
      href={wa.contactUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('whatsapp.floating')}
      title={t('whatsapp.floating')}
      className="group bg-whatsapp fixed end-4 bottom-20 z-30 grid size-14 place-items-center rounded-full text-white shadow-[0_10px_30px_-8px_rgb(22_163_74/0.7)] transition-transform hover:scale-105 active:scale-95 lg:end-6 lg:bottom-6"
    >
      <WhatsAppIcon className="relative size-7" />
    </a>
  )
}

export function CompareBar() {
  const { t } = useTranslation()
  const ids = useCompareIds()
  const { pathname } = useLocation()
  if (ids.length === 0 || pathname === '/comparateur' || pathname.startsWith('/commande')) return null
  return (
    <div className="animate-fade-up fixed inset-x-0 bottom-[4.5rem] z-30 flex justify-center px-4 lg:bottom-6">
      <div className="bg-popover shadow-lift flex items-center gap-2 rounded-2xl border p-2 ps-4">
        <GitCompareArrowsIcon className="text-primary size-4" />
        <span className="text-sm font-semibold">{t('compare.bar', { count: ids.length })}</span>
        <Button size="sm" asChild>
          <Link to="/comparateur">{t('compare.open')}</Link>
        </Button>
        <Button size="icon-sm" variant="ghost" onClick={compare.clear} aria-label={t('compare.clear')}>
          <XIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}

/** Clearly identifies demo mode so fictional data is never mistaken for real inventory. */
export function DemoBanner() {
  const { t } = useTranslation()
  if (!isDemoMode) return null
  return (
    <div role="note" className="bg-warning text-warning-foreground">
      <p className="container-page flex items-center justify-center gap-2 py-1.5 text-center text-xs font-semibold">
        <FlaskConicalIcon className="size-3.5 shrink-0" />
        {t('demo.banner')}
      </p>
    </div>
  )
}
