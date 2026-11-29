import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Direction } from 'radix-ui'
import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Toaster } from 'sonner'
import { BrandIcon } from '@/components/brand/logo'
import { ThemeProvider, useTheme } from '@/features/theme/theme-provider'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { isHexColor } from '@/lib/colors'

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 10 * 60_000,
        retry: (count, err) => count < 2 && !(err instanceof Error && err.message === 'forbidden'),
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  })
}

/** Applies validated admin colours as CSS custom properties (no arbitrary CSS/JS). */
function AppearanceApplier() {
  const { appearance, general } = useSiteSettings()
  useEffect(() => {
    const root = document.documentElement.style
    const set = (name: string, value: string) =>
      isHexColor(value) ? root.setProperty(name, value) : root.removeProperty(name)
    set('--brand-blue', appearance.primaryColor)
    set('--brand-cyan', appearance.accentColor)
    set('--brand-navy', appearance.navyColor)
  }, [appearance.primaryColor, appearance.accentColor, appearance.navyColor])
  useEffect(() => {
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
    if (!icon) return
    icon.setAttribute('href', general.faviconUrl || '/favicon.ico')
    if (general.faviconUrl) icon.removeAttribute('type')
    else icon.setAttribute('type', 'image/x-icon')
  }, [general.faviconUrl])
  return null
}

function ThemedToaster() {
  const { resolved } = useTheme()
  const locale = useLocale()
  return (
    <Toaster
      theme={resolved}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      position="top-center"
      richColors
      closeButton
      duration={3000}
      toastOptions={{ className: 'font-[inherit] rounded-xl' }}
    />
  )
}

function ThemeWithSettings({ children }: { children: ReactNode }) {
  const settings = useSiteSettings()
  return <ThemeProvider defaultTheme={settings.appearance.defaultTheme}>{children}</ThemeProvider>
}

function DirectionProvider({ children }: { children: ReactNode }) {
  const locale = useLocale()
  return <Direction.Provider dir={locale === 'ar' ? 'rtl' : 'ltr'}>{children}</Direction.Provider>
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(makeQueryClient)
  return (
    <QueryClientProvider client={client}>
      <ThemeWithSettings>
        <DirectionProvider>
          <AppearanceApplier />
          {children}
          <ThemedToaster />
        </DirectionProvider>
      </ThemeWithSettings>
    </QueryClientProvider>
  )
}

function ErrorFallback() {
  const { t } = useTranslation()
  return (
    <div role="alert" className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <BrandIcon className="mx-auto mb-4 size-14" />
        <h1 className="text-xl font-bold">{t('errors.title')}</h1>
        <p className="text-muted-foreground mt-2">{t('errors.boundary')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="bg-primary text-primary-foreground mt-5 rounded-xl px-5 py-2.5 font-semibold"
        >
          {t('errors.reload')}
        </button>
      </div>
    </div>
  )
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    // Logged locally only — no third-party error tracking (privacy, zero cost).
    console.error('[app] Unhandled error', error, info.componentStack)
  }
  render() {
    return this.state.error ? <ErrorFallback /> : this.props.children
  }
}
