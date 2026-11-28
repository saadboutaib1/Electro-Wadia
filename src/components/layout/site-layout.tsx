import { Suspense, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation } from 'react-router'
import { PageLoader } from '@/components/ui/feedback'
import { AnnouncementBar } from './announcement-bar'
import { CartDrawer } from './cart-drawer'
import { BottomNav, CompareBar, DemoBanner, WhatsAppFloat } from './floating'
import { Footer } from './footer'
import { Header } from './header'

function ScrollRestore() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

export function SiteLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="bg-primary text-primary-foreground sr-only z-[60] rounded-lg px-4 py-2 focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t('common.skipToContent')}
      </a>
      <ScrollRestore />
      <DemoBanner />
      <AnnouncementBar />
      <Header />
      {/* min-h keeps the footer below the fold while lazy pages load (no layout shift). */}
      <main id="main" className="min-h-dvh flex-1 pb-20 lg:pb-0">
        {/* Keyed by path: subtle page transition on navigation. */}
        <div key={pathname} className="animate-fade-up [animation-duration:320ms]">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <Footer />
      <BottomNav />
      <WhatsAppFloat />
      <CompareBar />
      <CartDrawer />
    </div>
  )
}
