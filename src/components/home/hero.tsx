import { ArrowRightIcon, BanknoteIcon, TruckIcon, WrenchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SmartLink } from '@/components/layout/page-parts'
import { ProductArt } from '@/components/product/product-art'
import { Button } from '@/components/ui/button'
import { useBanners, useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'
import type { Banner } from '@/types/domain'

const TONES: Record<Banner['tone'], string> = {
  blue: 'from-[#1d4ed8] to-[#0b2a5b]',
  navy: 'from-[#0b1f3a] to-[#071323]',
  orange: 'from-[#ea580c] to-[#9a3412]',
  purple: 'from-[#7c3aed] to-[#3b0764]',
  green: 'from-[#16a34a] to-[#14532d]',
}

/** Main hero: editable headline + CTAs, with optional admin-managed hero banners rotating on the side. */
export function Hero() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { appearance } = useSiteSettings()
  const { data: banners } = useBanners()
  const heroBanners = (banners ?? []).filter((b) => b.placement === 'hero')
  const [index, setIndex] = useState(0)
  const h = appearance.hero

  useEffect(() => {
    if (heroBanners.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setIndex((i) => (i + 1) % heroBanners.length), 6000)
    return () => clearInterval(id)
  }, [heroBanners.length])

  const current = heroBanners[index % Math.max(1, heroBanners.length)]

  return (
    <section className="container-page pt-4 sm:pt-6">
      <div className="bg-hero shadow-lift relative overflow-hidden rounded-[1.75rem] text-white">
        <div
          className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)] opacity-60"
          aria-hidden
        />
        <div className="relative grid items-center gap-8 px-6 py-10 sm:px-10 sm:py-14 lg:grid-cols-[1.1fr_1fr] lg:px-14 lg:py-16">
          <div className="animate-fade-up">
            {h.eyebrow && (
              <span className="text-cyan mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                <span className="bg-cyan size-1.5 rounded-full" aria-hidden />
                {tr(h.eyebrow, locale)}
              </span>
            )}
            <h1 className="text-[2rem] leading-[1.1] font-extrabold tracking-tight text-balance sm:text-5xl lg:text-[3.25rem]">
              {tr(h.title, locale)}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
              {tr(h.subtitle, locale)}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="xl" asChild>
                <SmartLink href={h.primaryCta.href}>
                  {tr(h.primaryCta.label, locale)}
                  <ArrowRightIcon className="rtl:rotate-180" />
                </SmartLink>
              </Button>
              {h.secondaryCta && (
                <Button size="xl" variant="glass" asChild>
                  <SmartLink href={h.secondaryCta.href}>
                    <WrenchIcon />
                    {tr(h.secondaryCta.label, locale)}
                  </SmartLink>
                </Button>
              )}
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              <li className="flex items-center gap-2">
                <BanknoteIcon className="text-cyan size-4" />
                {t('home.heroPoint1')}
              </li>
              <li className="flex items-center gap-2">
                <TruckIcon className="text-cyan size-4" />
                {t('home.heroPoint2')}
              </li>
            </ul>
          </div>

          <div className="relative hidden min-h-[320px] lg:block">
            {current ? (
              <SmartLink
                href={current.ctaHref ?? '/boutique'}
                className={cn(
                  'group absolute inset-0 flex flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br p-7 ring-1 ring-white/15',
                  TONES[current.tone],
                )}
              >
                {current.imageUrl && (
                  <img
                    src={current.imageUrl}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover opacity-60 transition group-hover:scale-105"
                  />
                )}
                <div key={current.id} className="animate-fade-up relative">
                  <p className="text-2xl font-bold">{tr(current.title, locale)}</p>
                  {current.subtitle && <p className="mt-2 text-white/80">{tr(current.subtitle, locale)}</p>}
                  {current.ctaLabel && (
                    <span className="text-cyan mt-4 inline-flex items-center gap-1.5 font-semibold">
                      {tr(current.ctaLabel, locale)} <ArrowRightIcon className="size-4 rtl:rotate-180" />
                    </span>
                  )}
                </div>
              </SmartLink>
            ) : (
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2 gap-4">
                {['art:laptop', 'art:gaming', 'art:camera', 'art:gpu'].map((src, i) => (
                  <div
                    key={src}
                    className={cn(
                      'animate-fade-up overflow-hidden rounded-3xl bg-white/95 shadow-lg ring-1 ring-white/20',
                      i === 0 && 'row-span-2',
                    )}
                    style={{ animationDelay: `${i * 90}ms` }}
                  >
                    <ProductArt src={src} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}
            {heroBanners.length > 1 && (
              <div className="absolute start-1/2 -bottom-5 flex -translate-x-1/2 gap-1.5 rtl:translate-x-1/2">
                {heroBanners.map((b, i) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`${i + 1} / ${heroBanners.length}`}
                    className={cn(
                      'h-1.5 rounded-full transition-all',
                      i === index ? 'w-6 bg-white' : 'w-1.5 bg-white/40',
                    )}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

/** Promotional banners (placement "promo"), shown as two side-by-side cards. */
export function PromoBanners() {
  const locale = useLocale()
  const { data: banners } = useBanners()
  const promo = (banners ?? []).filter((b) => b.placement === 'promo').slice(0, 2)
  if (!promo.length) return null
  return (
    <section className="container-page mt-12">
      <div className={cn('grid gap-4', promo.length > 1 && 'md:grid-cols-2')}>
        {promo.map((b) => (
          <SmartLink
            key={b.id}
            href={b.ctaHref ?? '/boutique'}
            className={cn(
              'group shadow-soft hover:shadow-lift relative flex min-h-44 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white transition sm:p-8',
              TONES[b.tone],
            )}
          >
            {b.imageUrl ? (
              <img
                src={b.imageUrl}
                alt=""
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-50 transition duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="bg-grid absolute inset-0 opacity-40" aria-hidden />
            )}
            <div className="relative">
              <p className="text-xl font-bold sm:text-2xl">{tr(b.title, locale)}</p>
              {b.subtitle && (
                <p className="mt-1.5 max-w-md text-sm text-white/80 sm:text-base">{tr(b.subtitle, locale)}</p>
              )}
              {b.ctaLabel && (
                <span className="text-navy mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-semibold transition group-hover:gap-2.5">
                  {tr(b.ctaLabel, locale)} <ArrowRightIcon className="size-4 rtl:rotate-180" />
                </span>
              )}
            </div>
          </SmartLink>
        ))}
      </div>
    </section>
  )
}
