import { ChevronDownIcon, HeartIcon, LayoutGridIcon, MenuIcon, PhoneIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { DynamicIcon } from '@/components/brand/icon-registry'
import { Logo } from '@/components/brand/logo'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog'
import { useFavoriteIds } from '@/features/lists/lists-store'
import { ui, useUi } from '@/features/ui/ui-store'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useCategories } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import { CartButton, LanguageSwitcher, ThemeToggle } from './header-controls'
import { SearchBar } from './search-bar'

const MAIN_LINKS = [
  { to: '/boutique', key: 'nav.shop' },
  { to: '/promotions', key: 'nav.promotions' },
  { to: '/nouveautes', key: 'nav.newArrivals' },
  { to: '/services/reparation', key: 'nav.repair' },
  { to: '/services/installation', key: 'nav.installation' },
  { to: '/devis', key: 'nav.quote' },
  { to: '/contact', key: 'nav.contact' },
] as const

export function Header() {
  const { t } = useTranslation()
  const favCount = useFavoriteIds().length

  return (
    <header className="border-border/60 bg-header supports-[backdrop-filter]:bg-header sticky top-0 z-40 border-b backdrop-blur-xl">
      <div className="container-page flex h-16 items-center gap-2 sm:gap-4 lg:h-[4.5rem]">
        <Button
          variant="ghost"
          size="icon"
          className="-ms-2 lg:hidden"
          onClick={() => ui.set({ menuOpen: true })}
          aria-label={t('header.openMenu')}
        >
          <MenuIcon />
        </Button>
        <Link to="/" className="shrink-0 rounded-xl" aria-label={t('common.home')}>
          <Logo />
        </Link>
        <SearchBar className="mx-auto hidden w-full max-w-xl md:block" />
        <div className="ms-auto flex items-center gap-0.5 sm:gap-1 md:ms-0">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <LanguageSwitcher variant="ghost" className="sm:hidden" />
          {/* On phones the theme toggle lives in the menu drawer to keep the header uncluttered. */}
          <ThemeToggle className="hidden sm:inline-flex" />
          <Button variant="ghost" size="icon" asChild className="relative hidden sm:inline-flex">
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
      <CategoryNav />
      <MobileMenu />
    </header>
  )
}

function CategoryNav() {
  const { t } = useTranslation()

  return (
    <nav aria-label={t('nav.categories')} className="border-border/50 hidden border-t lg:block">
      <div className="container-page flex h-12 items-center gap-1">
        <CategoryMenu />
        {MAIN_LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            className={({ isActive }) =>
              cn(
                'hover:bg-muted hover:text-foreground rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors',
                isActive ? 'text-primary' : 'text-muted-foreground',
                l.to === '/promotions' && !isActive && 'text-warning',
              )
            }
          >
            {t(l.key)}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/** Lightweight accessible disclosure menu (no popper library in the entry bundle). */
function CategoryMenu() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { pathname } = useLocation()
  const { data: categories } = useCategories()
  const roots = (categories ?? []).filter((c) => !c.parentId)
  const [open, setOpen] = useState(false)
  const id = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={wrap} className="relative me-2">
      <Button
        ref={button}
        variant="navy"
        size="sm"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <LayoutGridIcon />
        {t('nav.allCategories')}
        <ChevronDownIcon className={cn('size-4 opacity-70 transition-transform', open && 'rotate-180')} />
      </Button>
      {open && (
        <div
          id={id}
          className="bg-popover shadow-lift animate-in fade-in-0 slide-in-from-top-1 absolute start-0 top-[calc(100%+8px)] z-50 grid w-[34rem] grid-cols-2 gap-0.5 rounded-2xl border p-2"
        >
          {roots.map((c) => (
            <Link
              key={c.id}
              to={`/categorie/${c.slug}`}
              className="hover:bg-muted focus-visible:bg-muted flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm"
            >
              <DynamicIcon name={c.icon} className="text-primary size-4" />
              {tr(c.name, locale)}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function MobileMenu() {
  const { t } = useTranslation()
  const locale = useLocale()
  const open = useUi((s) => s.menuOpen)
  const { data: categories } = useCategories()
  const wa = useWhatsApp()
  const roots = (categories ?? []).filter((c) => !c.parentId)
  const close = () => ui.set({ menuOpen: false })
  const phones = wa.settings.contact.phones

  return (
    <Sheet open={open} onOpenChange={(o) => ui.set({ menuOpen: o })}>
      <SheetContent side="start" className="w-[86%] max-w-sm">
        <div className="flex items-center gap-3 border-b px-5 py-4">
          <Logo />
        </div>
        <SheetTitle className="sr-only">{t('common.menu')}</SheetTitle>
        <SheetDescription className="sr-only">{t('nav.categories')}</SheetDescription>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mb-4 flex items-center justify-between px-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
          <ul className="mb-4 grid gap-0.5">
            {MAIN_LINKS.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  onClick={close}
                  className={({ isActive }) =>
                    cn(
                      'block rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold',
                      isActive ? 'bg-primary/10 text-primary' : 'hover:bg-muted',
                    )
                  }
                >
                  {t(l.key)}
                </NavLink>
              </li>
            ))}
            <li>
              <NavLink
                to="/comparateur"
                onClick={close}
                className="hover:bg-muted block rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold"
              >
                {t('nav.compare')}
              </NavLink>
            </li>
          </ul>
          <p className="text-muted-foreground px-3 pb-2 text-xs font-semibold tracking-wider uppercase">
            {t('nav.categories')}
          </p>
          <ul className="grid gap-0.5">
            {roots.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/categorie/${c.slug}`}
                  onClick={close}
                  className="hover:bg-muted flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm"
                >
                  <span className="bg-primary/10 text-primary grid size-8 place-items-center rounded-lg">
                    <DynamicIcon name={c.icon} className="size-4" />
                  </span>
                  {tr(c.name, locale)}
                </Link>
              </li>
            ))}
          </ul>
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
