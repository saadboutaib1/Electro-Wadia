import { CctvIcon, ClockIcon, MapPinIcon, PhoneIcon, WrenchIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { DynamicIcon } from '@/components/brand/icon-registry'
import { WhatsAppIcon } from '@/components/brand/social-icons'
import { SectionHeader } from '@/components/layout/page-parts'
import { ProductCard, ProductCardSkeleton } from '@/components/product/product-card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/feedback'
import { useWhatsApp } from '@/features/whatsapp/use-whatsapp'
import { useBrands, useCategories, useProducts, useServices } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { tr } from '@/lib/localized'
import { formatMoroccanPhone, telHref } from '@/lib/phone'
import { cn } from '@/lib/utils'
import type { Product, ProductQuery, RepairService } from '@/types/domain'

export function CategoriesSection({ title, subtitle }: { title: string; subtitle: string }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const { data, isLoading } = useCategories()
  const roots = (data ?? []).filter((c) => !c.parentId).slice(0, 12)
  return (
    <section className="container-page mt-10 sm:mt-16">
      <SectionHeader
        title={title}
        subtitle={subtitle}
        action={
          <Button variant="link" asChild>
            <Link to="/boutique">{t('common.seeAll')}</Link>
          </Button>
        }
      />
      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
        {isLoading
          ? Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} className="min-h-28 rounded-2xl sm:min-h-32" />
            ))
          : roots.map((c, i) => (
              <Link
                key={c.id}
                to={`/categorie/${c.slug}`}
                style={{ animationDelay: `${i * 30}ms` }}
                className="storefront-category group animate-fade-up bg-card flex min-h-28 flex-col items-center justify-center gap-3 rounded-2xl border p-2 text-center transition-colors sm:min-h-32 sm:p-4"
              >
                {c.imageUrl ? (
                  <img src={c.imageUrl} alt="" loading="lazy" className="size-12 object-contain sm:size-14" />
                ) : (
                  <span className="storefront-category-icon grid size-12 place-items-center rounded-xl border transition-colors sm:size-14">
                    <DynamicIcon name={c.icon} className="size-6 sm:size-7" strokeWidth={1.7} />
                  </span>
                )}
                <span className="text-sm leading-tight font-semibold">{tr(c.name, locale)}</span>
              </Link>
            ))}
      </div>
    </section>
  )
}

/** Horizontal product rail (scroll-snap on mobile, grid on desktop). Hidden when empty. */
export function ProductRail({
  title,
  subtitle,
  query,
  href,
  hideWhenEmpty = true,
  filter,
}: {
  title: string
  subtitle?: string
  query: ProductQuery
  href: string
  hideWhenEmpty?: boolean
  filter?: (p: Product) => boolean
}) {
  const { t } = useTranslation()
  const { data, isLoading } = useProducts({ pageSize: 8, ...query })
  const { data: brands } = useBrands()
  const brandMap = new Map((brands ?? []).map((b) => [b.id, b]))
  const items = (data?.items ?? []).filter(filter ?? (() => true))
  if (!isLoading && items.length === 0 && hideWhenEmpty) return null

  return (
    <section className="container-page mt-12 sm:mt-16">
      <SectionHeader
        title={title}
        subtitle={subtitle}
        action={
          <Button variant="link" asChild>
            <Link to={href}>{t('common.seeAll')}</Link>
          </Button>
        }
      />
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-ps-4 gap-3 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {isLoading
          ? Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="w-[48%] shrink-0 snap-start sm:w-auto">
                <ProductCardSkeleton />
              </div>
            ))
          : items.slice(0, 8).map((p) => (
              <div key={p.id} className="w-[48%] shrink-0 snap-start sm:w-auto">
                <ProductCard product={p} brand={brandMap.get(p.brandId ?? '')} />
              </div>
            ))}
      </div>
    </section>
  )
}

function ServiceTile({ s, accent }: { s: RepairService; accent: 'repair' | 'navy' }) {
  const { t } = useTranslation()
  const locale = useLocale()
  return (
    <li className="bg-card/80 hover:bg-card flex items-start gap-3 rounded-2xl border p-4 transition-colors">
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl',
          accent === 'repair' ? 'bg-repair text-repair-foreground' : 'bg-primary/10 text-primary',
        )}
      >
        <DynamicIcon name={s.icon} className="size-5" />
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{tr(s.name, locale)}</span>
        <span className="text-muted-foreground mt-0.5 block text-xs">
          {s.priceFrom != null
            ? t('services.priceFrom', { price: formatPrice(s.priceFrom, locale) })
            : t('services.priceOnQuote')}
        </span>
      </span>
    </li>
  )
}

export function ServicesSection({
  kind,
  title,
  subtitle,
}: {
  kind: 'repair' | 'surveillance'
  title: string
  subtitle: string
}) {
  const { t } = useTranslation()
  const { data } = useServices()
  const isRepair = kind === 'repair'
  const list = (data ?? []).filter((s) => (isRepair ? s.kind === 'repair' : s.kind !== 'repair')).slice(0, 6)
  return (
    <section className="container-page mt-12 sm:mt-16">
      <div
        className={cn(
          'storefront-feature text-foreground relative overflow-hidden rounded-2xl border p-5 sm:p-10',
          isRepair && 'storefront-feature--purple',
        )}
      >
        <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-center">
          <div>
            <span
              className={cn(
                'mb-4 inline-grid size-12 place-items-center rounded-2xl',
                isRepair ? 'bg-repair text-repair-foreground' : 'bg-primary/10 text-primary',
              )}
            >
              {isRepair ? <WrenchIcon className="size-6" /> : <CctvIcon className="size-6" />}
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
            <p className="text-muted-foreground mt-3 max-w-md">{subtitle}</p>
            <div className="mt-6 flex flex-col flex-wrap gap-3 sm:flex-row">
              <Button
                size="lg"
                variant={isRepair ? 'repair' : 'primary'}
                className="h-auto min-h-12 py-2 text-center whitespace-normal"
                asChild
              >
                <Link to={`/devis?type=${isRepair ? 'repair' : 'installation'}`}>
                  {isRepair ? t('home.repairCta') : t('home.surveillanceCta')}
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to={isRepair ? '/services/reparation' : '/services/installation'}>
                  {t('common.learnMore')}
                </Link>
              </Button>
            </div>
          </div>
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {list.map((s) => (
              <ServiceTile key={s.id} s={s} accent={isRepair ? 'repair' : 'navy'} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function AdvantagesSection({ title }: { title: string }) {
  const locale = useLocale()
  const { settings } = useWhatsApp()
  const items = settings.appearance.advantages
  if (!items.length) return null
  return (
    <section className="container-page mt-12 sm:mt-16">
      <h2 className="mb-6 text-center text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((a, i) => (
          <li key={i} className="border-border/70 bg-card shadow-soft rounded-2xl border p-5">
            <span className="bg-primary/10 text-primary mb-3 grid size-11 place-items-center rounded-xl">
              <DynamicIcon name={a.icon} className="size-5" />
            </span>
            <h3 className="font-semibold">{tr(a.title, locale)}</h3>
            <p className="text-muted-foreground mt-1 text-sm">{tr(a.text, locale)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ContactSection({ title, subtitle }: { title: string; subtitle: string }) {
  const { t } = useTranslation()
  const locale = useLocale()
  const wa = useWhatsApp()
  const g = wa.settings.general
  return (
    <section className="container-page mt-12 sm:mt-16">
      <div className="storefront-contact bg-card grid grid-cols-1 gap-6 rounded-2xl border p-5 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.65fr)] lg:items-center">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
          <p className="text-muted-foreground mt-2">{subtitle}</p>
          <ul className="mt-6 grid gap-3 text-sm">
            <li className="flex items-start gap-3">
              <MapPinIcon className="text-primary mt-0.5 size-5" />
              <span>{tr(g.address, locale)}</span>
            </li>
            {g.hours && (
              <li className="flex items-start gap-3">
                <ClockIcon className="text-primary mt-0.5 size-5" />
                <span className="whitespace-pre-line">{tr(g.hours, locale)}</span>
              </li>
            )}
            {wa.settings.contact.phones.map((p) => (
              <li key={p.id} className="flex items-center gap-3">
                <PhoneIcon className="text-primary size-5" />
                <a href={telHref(p.number)} dir="ltr" className="hover:text-primary font-semibold">
                  {formatMoroccanPhone(p.number)}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
          {wa.contactUrl && (
            <Button
              size="xl"
              variant="whatsapp"
              className="h-auto min-h-14 px-4 py-2 text-center whitespace-normal"
              onClick={() => wa.contactUrl && wa.open(wa.contactUrl)}
            >
              <WhatsAppIcon className="size-5" />
              {t('contact.writeUs')}
            </Button>
          )}
          {g.mapUrl && (
            <Button size="xl" variant="outline" asChild>
              <a href={g.mapUrl} target="_blank" rel="noopener noreferrer">
                <MapPinIcon />
                {t('home.directions')}
              </a>
            </Button>
          )}
          <Button size="xl" variant="navy" asChild>
            <Link to="/contact">{t('nav.contact')}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
