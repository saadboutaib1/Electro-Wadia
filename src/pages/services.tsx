import { ClipboardCheckIcon, MessageSquareTextIcon, WrenchIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { DynamicIcon } from '@/components/brand/icon-registry'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { Breadcrumbs } from '@/components/layout/page-parts'
import { Seo } from '@/components/seo'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/feedback'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useServices } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { INSTALLATION_ANCHORS } from '@/lib/storefront-navigation'
import { cn } from '@/lib/utils'
import { buildServiceMessage } from '@/lib/whatsapp'

const installationAnchors: readonly string[] = Object.values(INSTALLATION_ANCHORS)

export default function ServicesPage({ kind }: { kind: 'repair' | 'installation' }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const wa = useWhatsApp()
  const { data, isLoading } = useServices()
  const isRepair = kind === 'repair'
  const services = (data ?? []).filter((s) => (isRepair ? s.kind === 'repair' : s.kind !== 'repair'))
  const title = isRepair ? t('services.repairTitle') : t('services.installTitle')
  const subtitle = isRepair ? t('services.repairSubtitle') : t('services.installSubtitle')
  const quoteType = isRepair ? 'repair' : 'installation'
  const { hash, key } = useLocation()
  const serviceList = useRef<HTMLElement>(null)

  useEffect(() => {
    const anchor = hash.slice(1)
    if (isRepair || isLoading || !installationAnchors.includes(anchor)) return
    // The route and its async list must render before a deep link can scroll.
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(anchor) ?? serviceList.current
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [hash, isLoading, isRepair, key])

  const waUrl = (serviceName?: string) =>
    wa.serviceUrl(
      buildServiceMessage(
        wa.settings,
        isRepair ? 'repair' : 'installation',
        { service: serviceName ?? null },
        locale,
      ),
    )

  const steps = [
    { icon: MessageSquareTextIcon, title: t('services.step1Title'), text: t('services.step1Text') },
    { icon: ClipboardCheckIcon, title: t('services.step2Title'), text: t('services.step2Text') },
    { icon: WrenchIcon, title: t('services.step3Title'), text: t('services.step3Text') },
  ]

  return (
    <>
      <Seo
        title={title}
        description={subtitle}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          serviceType: title,
          provider: {
            '@type': 'LocalBusiness',
            name: wa.settings.general.businessName,
            address: {
              '@type': 'PostalAddress',
              addressLocality: wa.settings.general.city,
              addressCountry: 'MA',
            },
          },
          areaServed: wa.settings.general.city,
        }}
      />
      <section
        className={cn(
          'storefront-feature text-foreground border-b',
          isRepair && 'storefront-feature--purple',
        )}
      >
        <div className="container-page py-10 sm:py-14">
          <Breadcrumbs
            items={[
              { label: t('nav.services') },
              { label: isRepair ? t('nav.repair') : t('nav.installation') },
            ]}
            className="mb-6"
          />
          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
            {title}
          </h1>
          <p className="text-muted-foreground mt-4 max-w-2xl sm:text-lg">{subtitle}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="xl" variant={isRepair ? 'repair' : 'primary'} asChild>
              <Link to={`/devis?type=${quoteType}`}>{t('services.requestQuote')}</Link>
            </Button>
            {wa.canRequestService && (
              <Button
                size="xl"
                variant="whatsapp"
                onClick={() => {
                  const u = waUrl()
                  if (u) wa.open(u)
                }}
              >
                <WhatsAppIcon className="size-5" />
                {t('services.quoteWhatsApp')}
              </Button>
            )}
          </div>
        </div>
      </section>

      <section ref={serviceList} tabIndex={-1} className="container-page mt-12">
        <h2 className="mb-6 text-2xl font-extrabold tracking-tight">{t('services.ourServices')}</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-44" />)
            : services.map((s) => (
                <li
                  key={s.id}
                  id={!isRepair && installationAnchors.includes(s.slug) ? s.slug : undefined}
                  tabIndex={!isRepair && installationAnchors.includes(s.slug) ? -1 : undefined}
                  className="group border-border/70 bg-card shadow-soft hover:shadow-lift flex flex-col rounded-2xl border p-5 transition hover:-translate-y-0.5"
                >
                  {s.imageUrl && (
                    <img
                      src={s.imageUrl}
                      alt=""
                      loading="lazy"
                      className="mb-4 aspect-video w-full rounded-xl object-cover"
                    />
                  )}
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        'grid size-11 shrink-0 place-items-center rounded-xl',
                        isRepair ? 'bg-repair/10 text-repair' : 'bg-primary/10 text-primary',
                      )}
                    >
                      <DynamicIcon name={s.icon} className="size-5" />
                    </span>
                    <div>
                      <h3 className="font-bold">{tr(s.name, locale)}</h3>
                      <p className="text-muted-foreground mt-1 text-sm font-semibold">
                        {s.priceFrom != null
                          ? t('services.priceFrom', { price: formatPrice(s.priceFrom, locale) })
                          : t('services.priceOnQuote')}
                      </p>
                    </div>
                  </div>
                  {s.description && (
                    <p className="text-muted-foreground mt-3 flex-1 text-sm leading-relaxed">
                      {tr(s.description, locale)}
                    </p>
                  )}
                  <div className="mt-4 flex gap-2">
                    <Button size="sm" variant={isRepair ? 'repair' : 'primary'} asChild className="flex-1">
                      <Link to={`/devis?type=${s.kind}&service=${s.id}`}>{t('services.requestQuote')}</Link>
                    </Button>
                    {wa.canRequestService && (
                      <Button
                        size="icon-sm"
                        variant="whatsapp"
                        aria-label={`${t('services.quoteWhatsApp')} — ${tr(s.name, locale)}`}
                        onClick={() => {
                          const u = waUrl(tr(s.name, locale))
                          if (u) wa.open(u)
                        }}
                      >
                        <WhatsAppIcon className="size-4" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
        </ul>
      </section>

      <section className="container-page mt-14">
        <h2 className="mb-6 text-center text-2xl font-extrabold tracking-tight">
          {t('services.howItWorks')}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li
              key={i}
              className="border-border/70 bg-card shadow-soft relative rounded-2xl border p-6 text-center"
            >
              <span className="text-muted-foreground absolute start-4 top-4 text-xs font-bold">0{i + 1}</span>
              <span
                className={cn(
                  'mx-auto grid size-12 place-items-center rounded-2xl',
                  isRepair ? 'bg-repair/10 text-repair' : 'bg-primary/10 text-primary',
                )}
              >
                <s.icon className="size-6" />
              </span>
              <h3 className="mt-4 font-bold">{s.title}</h3>
              <p className="text-muted-foreground mt-1 text-sm">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
