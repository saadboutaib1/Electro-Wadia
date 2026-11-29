import {
  BellRingIcon,
  CctvIcon,
  ChevronDownIcon,
  ClipboardListIcon,
  FlameIcon,
  GitCompareArrowsIcon,
  HouseIcon,
  LayoutGridIcon,
  PhoneIcon,
  WrenchIcon,
  ZapIcon,
} from 'lucide-react'
import { Collapsible, DropdownMenu } from 'radix-ui'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { useMediaQuery } from '@/hooks/use-debounce'
import {
  INSTALLATION_ANCHORS,
  INSTALLATION_PATH,
  isCatalogueRoute,
  isServicesRoute,
} from '@/lib/storefront-navigation'
import { cn } from '@/lib/utils'

const HOME = { to: '/', label: 'nav.home', Icon: HouseIcon } as const
const CATALOGUE = { to: '/boutique', label: 'nav.shop', Icon: LayoutGridIcon } as const
const PROMOTIONS = { to: '/promotions', label: 'nav.promotions', Icon: FlameIcon } as const
const CONTACT = { to: '/contact', label: 'nav.contact', Icon: PhoneIcon } as const
const COMPARE = { to: '/comparateur', label: 'nav.compare', Icon: GitCompareArrowsIcon } as const

const SERVICE_LINKS = [
  { to: '/services/reparation', label: 'nav.computerRepair', Icon: WrenchIcon },
  { to: `${INSTALLATION_PATH}#${INSTALLATION_ANCHORS.cameras}`, label: 'nav.cameras', Icon: CctvIcon },
  { to: `${INSTALLATION_PATH}#${INSTALLATION_ANCHORS.alarms}`, label: 'nav.alarms', Icon: BellRingIcon },
  { to: `${INSTALLATION_PATH}#${INSTALLATION_ANCHORS.electrical}`, label: 'nav.electrical', Icon: ZapIcon },
  { to: '/devis', label: 'nav.quote', Icon: ClipboardListIcon },
] as const

const desktopItem =
  'relative inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition-colors duration-200 hover:bg-muted/55 xl:px-4'
const activeIndicator =
  'text-primary after:bg-primary after:absolute after:inset-x-3.5 after:bottom-0 after:h-0.5 after:rounded-full xl:after:inset-x-4'
const drawerItem =
  'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm font-semibold transition-colors duration-200 hover:bg-muted'

function MainNavLink({
  item,
  drawer,
  onNavigate,
}: {
  item: typeof HOME | typeof CATALOGUE | typeof PROMOTIONS | typeof CONTACT | typeof COMPARE
  drawer?: boolean
  onNavigate?: () => void
}) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const exact = pathname === item.to
  const active = exact || (item === CATALOGUE && isCatalogueRoute(pathname))

  return (
    <Link
      to={item.to}
      onClick={onNavigate}
      aria-current={exact ? 'page' : active ? 'location' : undefined}
      className={cn(
        drawer ? drawerItem : desktopItem,
        item === PROMOTIONS ? 'text-warning' : 'text-muted-foreground hover:text-foreground',
        active && (drawer ? 'bg-primary/10 text-primary' : activeIndicator),
      )}
    >
      <item.Icon className={cn('size-4 shrink-0', item === PROMOTIONS && 'text-warning')} aria-hidden />
      {t(item.label)}
    </Link>
  )
}

function ServiceLinks({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation()
  const { pathname, hash } = useLocation()

  return SERVICE_LINKS.map(({ to, label, Icon }) => {
    const exact = `${pathname}${hash}` === to
    const installationOverview = pathname === INSTALLATION_PATH && !hash && label === 'nav.electrical'
    const link = (
      <Link
        to={to}
        onClick={onNavigate}
        aria-current={exact ? (hash ? 'location' : 'page') : installationOverview ? 'location' : undefined}
        className={cn(
          drawerItem,
          'data-highlighted:bg-muted data-highlighted:text-foreground',
          (exact || installationOverview) && 'bg-primary/10 text-primary',
        )}
      >
        <Icon className="text-primary size-4 shrink-0" aria-hidden />
        {t(label)}
      </Link>
    )
    return onNavigate ? (
      <li key={to}>{link}</li>
    ) : (
      <DropdownMenu.Item key={to} asChild>
        {link}
      </DropdownMenu.Item>
    )
  })
}

export function DesktopNavigation() {
  const { t } = useTranslation()
  const { pathname, key } = useLocation()
  const desktop = useMediaQuery('(min-width: 64rem)')
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const serviceActive = isServicesRoute(pathname)

  useEffect(() => setOpen(false), [desktop, key])

  return (
    <nav aria-label={t('nav.primary')} className="hidden border-t lg:block">
      <ul className="container-page flex h-[3.25rem] items-center justify-center gap-1 xl:gap-3">
        {[HOME, CATALOGUE, PROMOTIONS].map((item) => (
          <li key={item.to}>
            <MainNavLink item={item} />
          </li>
        ))}
        <li>
          <DropdownMenu.Root modal={false} open={open && desktop} onOpenChange={setOpen}>
            <DropdownMenu.Trigger
              ref={trigger}
              aria-current={serviceActive ? 'location' : undefined}
              className={cn(
                desktopItem,
                'group text-muted-foreground hover:text-foreground data-[state=open]:bg-muted/55',
                serviceActive && activeIndicator,
              )}
            >
              <WrenchIcon className="size-4 shrink-0" aria-hidden />
              {t('nav.services')}
              <ChevronDownIcon
                className="size-3.5 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                aria-hidden
              />
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="start"
                sideOffset={8}
                collisionPadding={16}
                onInteractOutside={(event) => {
                  // The trigger handles its own toggling, including during the exit animation.
                  if (event.target instanceof Node && trigger.current?.contains(event.target)) {
                    event.preventDefault()
                  }
                }}
                onCloseAutoFocus={(event) => {
                  if (trigger.current?.getAttribute('aria-expanded') === 'true') event.preventDefault()
                }}
                className="bg-popover text-popover-foreground shadow-soft data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-top-1 z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] w-72 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border p-1.5 duration-200 data-[state=closed]:pointer-events-none motion-reduce:animate-none"
              >
                <ServiceLinks />
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </li>
        <li>
          <MainNavLink item={CONTACT} />
        </li>
      </ul>
    </nav>
  )
}

export function DrawerNavigation({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const serviceActive = isServicesRoute(pathname)

  return (
    <nav aria-label={t('nav.primary')}>
      <ul className="grid gap-0.5">
        {[CATALOGUE, PROMOTIONS].map((item) => (
          <li key={item.to}>
            <MainNavLink item={item} drawer onNavigate={onNavigate} />
          </li>
        ))}
        <li>
          <Collapsible.Root defaultOpen={serviceActive}>
            <Collapsible.Trigger
              aria-current={serviceActive ? 'location' : undefined}
              className={cn(
                'group text-muted-foreground',
                drawerItem,
                serviceActive && 'bg-primary/10 text-primary',
              )}
            >
              <WrenchIcon className="size-4 shrink-0" aria-hidden />
              {t('nav.services')}
              <ChevronDownIcon
                className="ms-auto size-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180 motion-reduce:transition-none"
                aria-hidden
              />
            </Collapsible.Trigger>
            <Collapsible.Content className="data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 duration-200 motion-reduce:animate-none">
              <ul className="ms-4 mt-1 grid gap-0.5 border-s ps-2">
                <ServiceLinks onNavigate={onNavigate} />
              </ul>
            </Collapsible.Content>
          </Collapsible.Root>
        </li>
        {[CONTACT, COMPARE].map((item) => (
          <li key={item.to}>
            <MainNavLink item={item} drawer onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </nav>
  )
}
