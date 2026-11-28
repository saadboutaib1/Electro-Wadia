import './admin-i18n'
import {
  BarChart3Icon,
  ClipboardListIcon,
  ExternalLinkIcon,
  FileTextIcon,
  FolderTreeIcon,
  HistoryIcon,
  HouseIcon,
  ImagesIcon,
  LogOutIcon,
  MenuIcon,
  PackageIcon,
  PercentIcon,
  SettingsIcon,
  ShoppingCartIcon,
  TagIcon,
  UsersIcon,
  WrenchIcon,
  type LucideIcon,
} from 'lucide-react'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { Logo } from '@/components/brand/logo'
import { LanguageSwitcher, ThemeToggle } from '@/components/layout/header-controls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog'
import { PageLoader } from '@/components/ui/feedback'
import { isDemoMode } from '@/config/env'
import { getAdmin } from '@/data'
import { cn } from '@/lib/utils'
import { AdminAuthProvider, useAdminSession } from './use-admin'
import { LoginPage, ResetPasswordPage, UpdatePasswordPage } from './pages/auth'

const Overview = lazy(() => import('./pages/overview'))
const Products = lazy(() => import('./pages/products'))
const ProductEditor = lazy(() => import('./pages/product-editor'))
const Categories = lazy(() => import('./pages/categories'))
const Brands = lazy(() => import('./pages/brands'))
const Orders = lazy(() => import('./pages/orders'))
const OrderDetail = lazy(() => import('./pages/order-detail'))
const Promotions = lazy(() => import('./pages/promotions'))
const ServicesAdmin = lazy(() => import('./pages/services'))
const Requests = lazy(() => import('./pages/requests'))
const Media = lazy(() => import('./pages/media'))
const Homepage = lazy(() => import('./pages/homepage'))
const Pages = lazy(() => import('./pages/pages'))
const Settings = lazy(() => import('./pages/settings'))
const Users = lazy(() => import('./pages/users'))
const Audit = lazy(() => import('./pages/audit'))

interface NavItem {
  to: string
  key: string
  icon: LucideIcon
  superOnly?: boolean
}

const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'overview', items: [{ to: '/admin', key: 'nav.overview', icon: BarChart3Icon }] },
  {
    group: 'nav.catalog',
    items: [
      { to: '/admin/produits', key: 'nav.products', icon: PackageIcon },
      { to: '/admin/categories', key: 'nav.categories', icon: FolderTreeIcon },
      { to: '/admin/marques', key: 'nav.brands', icon: TagIcon },
      { to: '/admin/promotions', key: 'nav.promotions', icon: PercentIcon },
    ],
  },
  {
    group: 'nav.sales',
    items: [
      { to: '/admin/commandes', key: 'nav.orders', icon: ShoppingCartIcon },
      { to: '/admin/demandes', key: 'nav.requests', icon: ClipboardListIcon },
      { to: '/admin/prestations', key: 'nav.serviceCatalog', icon: WrenchIcon, superOnly: true },
    ],
  },
  {
    group: 'nav.content',
    items: [
      { to: '/admin/accueil', key: 'nav.homepage', icon: HouseIcon },
      { to: '/admin/pages', key: 'nav.pages', icon: FileTextIcon, superOnly: true },
      { to: '/admin/medias', key: 'nav.media', icon: ImagesIcon },
    ],
  },
  {
    group: 'nav.settings',
    items: [
      { to: '/admin/parametres', key: 'nav.settings', icon: SettingsIcon, superOnly: true },
      { to: '/admin/utilisateurs', key: 'nav.users', icon: UsersIcon, superOnly: true },
      { to: '/admin/journal', key: 'nav.audit', icon: HistoryIcon, superOnly: true },
    ],
  },
]

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation('admin')
  const { session, isSuperAdmin } = useAdminSession()
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-5 py-5">
        <Logo compact />
        <div className="leading-tight">
          <p className="text-sm font-extrabold">ELECTRO WADIA</p>
          <p className="text-muted-foreground text-xs">{t('brand')}</p>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label={t('brand')}>
        {NAV.map((g) => {
          const items = g.items.filter((i) => !i.superOnly || isSuperAdmin)
          if (!items.length) return null
          return (
            <div key={g.group} className="mb-4">
              {g.group !== 'overview' && (
                <p className="text-muted-foreground px-3 pb-1.5 text-[0.68rem] font-semibold tracking-wider uppercase">
                  {t(g.group as 'nav.catalog')}
                </p>
              )}
              <ul className="grid gap-0.5">
                {items.map((i) => (
                  <li key={i.to}>
                    <NavLink
                      to={i.to}
                      end={i.to === '/admin'}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-primary text-primary-foreground shadow-sm'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )
                      }
                    >
                      <i.icon className="size-[18px]" />
                      {t(i.key as 'nav.products')}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </nav>
      <div className="border-t p-4">
        <p className="truncate text-sm font-medium">{session?.email}</p>
        <div className="mt-1 flex items-center gap-2">
          <Badge variant={session?.role === 'super_admin' ? 'solid' : 'muted'}>
            {t(`users.roles.${session?.role ?? 'none'}`)}
          </Badge>
          {session?.isDemo && <Badge variant="warning">{t('common.demoMode')}</Badge>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-3 w-full justify-start"
          onClick={async () => {
            await (await getAdmin()).signOut()
          }}
        >
          <LogOutIcon /> {t('nav.signOut')}
        </Button>
      </div>
    </div>
  )
}

function AdminLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation('admin')
  const [open, setOpen] = useState(false)
  const { session } = useAdminSession()
  return (
    <div className="bg-background min-h-dvh lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="bg-card sticky top-0 hidden h-dvh border-e lg:block">
        <Sidebar />
      </aside>
      <div className="min-w-0">
        <header className="bg-header sticky top-0 z-30 flex h-14 items-center gap-2 border-b px-4 backdrop-blur-xl">
          <Button
            variant="ghost"
            size="icon"
            className="-ms-2 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label={t('brand')}
          >
            <MenuIcon />
          </Button>
          <span className="font-bold lg:hidden">{t('brand')}</span>
          <div className="ms-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/" target="_blank">
                <ExternalLinkIcon /> <span className="hidden sm:inline">{t('viewStore')}</span>
              </Link>
            </Button>
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </header>
        {session?.isDemo && (
          <div className="bg-warning/12 text-warning px-4 py-2 text-center text-xs font-semibold">
            {t('common.demoNotice')}
          </div>
        )}
        <main>
          <Suspense fallback={<PageLoader />}>{children}</Suspense>
        </main>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="start" className="w-[82%] max-w-xs">
          <SheetTitle className="sr-only">{t('brand')}</SheetTitle>
          <SheetDescription className="sr-only">{t('brand')}</SheetDescription>
          <Sidebar onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  )
}

function Protected({ children, superOnly }: { children: ReactNode; superOnly?: boolean }) {
  const { session, loading, isSuperAdmin } = useAdminSession()
  const location = useLocation()
  if (loading) return <PageLoader />
  if (!session) return <Navigate to="/admin/connexion" replace state={{ from: location.pathname }} />
  if (superOnly && !isSuperAdmin) return <Navigate to="/admin" replace />
  return <>{children}</>
}

/** Admin is a separate, lazily-loaded bundle. Never indexed, never cached by the service worker. */
export function AdminApp() {
  const p = (el: ReactNode, superOnly = false) => (
    <Protected superOnly={superOnly}>
      <AdminLayout>{el}</AdminLayout>
    </Protected>
  )
  return (
    <AdminAuthProvider>
      <title>Administration — ELECTRO WADIA</title>
      <meta name="robots" content="noindex, nofollow" />
      <Routes>
        <Route path="connexion" element={<LoginPage demoAvailable={isDemoMode} />} />
        <Route path="mot-de-passe" element={<ResetPasswordPage />} />
        <Route path="nouveau-mot-de-passe" element={<UpdatePasswordPage />} />
        <Route index element={p(<Overview />)} />
        <Route path="produits" element={p(<Products />)} />
        <Route path="produits/nouveau" element={p(<ProductEditor />)} />
        <Route path="produits/:id" element={p(<ProductEditor />)} />
        <Route path="categories" element={p(<Categories />)} />
        <Route path="marques" element={p(<Brands />)} />
        <Route path="promotions" element={p(<Promotions />)} />
        <Route path="commandes" element={p(<Orders />)} />
        <Route path="commandes/:id" element={p(<OrderDetail />)} />
        <Route path="demandes" element={p(<Requests />)} />
        <Route path="prestations" element={p(<ServicesAdmin />, true)} />
        <Route path="medias" element={p(<Media />)} />
        <Route path="accueil" element={p(<Homepage />)} />
        <Route path="pages" element={p(<Pages />, true)} />
        <Route path="parametres" element={p(<Settings />, true)} />
        <Route path="utilisateurs" element={p(<Users />, true)} />
        <Route path="journal" element={p(<Audit />, true)} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </AdminAuthProvider>
  )
}
