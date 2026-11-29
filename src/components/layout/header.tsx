import { HeartIcon, MenuIcon, PhoneIcon } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { BrandLogo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog'
import { useFavoriteIds } from '@/features/lists/lists-store'
import { ui, useUi } from '@/features/ui/ui-store'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useMediaQuery } from '@/hooks/use-debounce'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { CartButton, HeaderPreferences } from './header-controls'
import { SearchBar } from './search-bar'
import { DesktopNavigation, DrawerNavigation } from './storefront-navigation'

export function Header() {
  const { t } = useTranslation()
  const favCount = useFavoriteIds().length

  return (
    <header className="storefront-header sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="container-page storefront-header-row flex h-16 items-center gap-2 sm:gap-5 lg:h-[4.75rem]">
        <Button
          variant="ghost"
          size="icon"
          className="-ms-2 lg:hidden"
          onClick={() => ui.set({ menuOpen: true })}
          aria-label={t('header.openMenu')}
        >
          <MenuIcon />
        </Button>
        <BrandLogo homeLink className="hidden min-[400px]:block" />
        <BrandLogo compact homeLink className="min-[400px]:hidden" />
        <SearchBar className="mx-auto hidden min-w-0 flex-1 md:block" />
        <div className="ms-auto flex items-center gap-0.5 sm:gap-1 md:ms-0">
          <HeaderPreferences className="hidden lg:inline-flex" />
          <Button variant="ghost" size="icon" asChild className="relative">
            <Link to="/favoris" aria-label={t('header.favorites')}>
              <HeartIcon />
              {favCount > 0 && (
                <span className="bg-destructive ring-card absolute -end-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[0.68rem] font-bold text-white ring-2">
                  {favCount}
                </span>
              )}
            </Link>
          </Button>
          <CartButton />
        </div>
      </div>
      <div className="container-page pb-3 md:hidden">
        <SearchBar />
      </div>
      <DesktopNavigation />
      <MobileMenu />
    </header>
  )
}

function MobileMenu() {
  const { t } = useTranslation()
  const open = useUi((s) => s.menuOpen)
  // Match the lg breakpoint used by the header navigation and drawer trigger.
  const desktop = useMediaQuery('(min-width: 64rem)')
  const wa = useWhatsApp()
  const close = () => ui.set({ menuOpen: false })
  const phones = wa.settings.contact.phones

  useEffect(() => {
    if (desktop && open) ui.set({ menuOpen: false })
  }, [desktop, open])

  return (
    <Sheet open={open && !desktop} onOpenChange={(o) => ui.set({ menuOpen: o })}>
      <SheetContent side="start" className="w-[86%] max-w-sm">
        <div className="flex items-center gap-3 border-b px-5 py-4">
          <Link to="/" onClick={close} className="rounded-md">
            <BrandLogo />
          </Link>
        </div>
        <SheetTitle className="sr-only">{t('common.menu')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.primary')}</SheetDescription>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-4 flex items-center px-2 lg:hidden">
            <HeaderPreferences />
          </div>
          <DrawerNavigation onNavigate={close} />
        </div>
        <div className="pb-safe grid gap-2 border-t p-4">
          {wa.contactUrl && (
            <Button variant="whatsapp" onClick={() => wa.contactUrl && wa.open(wa.contactUrl)}>
              <WhatsAppIcon className="size-5" />
              {t('footer.whatsapp')}
            </Button>
          )}
          {phones[0] && (
            <Button variant="outline" asChild>
              <a href={telHref(phones[0].number)} dir="ltr">
                <PhoneIcon />
                {formatMoroccanPhone(phones[0].number)}
              </a>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
