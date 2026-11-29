import { BanknoteIcon, StoreIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SmartLink } from '@/components/layout/page-parts'
import { DEFAULT_SETTINGS, storefrontHeroSettings } from '@/config/default-settings'
import { useTheme } from '@/features/theme/theme-provider'
import { useBanners, useDeliveryZones, usePaymentMethods, useSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import { cn } from '@/lib/utils'

const photoPath = import.meta.env.BASE_URL + 'images/gaming-setup-'
const photoSets = {
  light: themePhotoSet(`${photoPath}light-`),
  dark: themePhotoSet(photoPath),
}
const photoSizes =
  '(min-width: 1280px) 615px, (min-width: 768px) 49vw, (min-width: 576px) 544px, calc(100vw - 2rem)'
const heroBrand = 'ELECTRO WADIA'

function themePhotoSet(prefix: string) {
  return {
    src: `${prefix}960.webp`,
    srcSet: [600, 960, 1440].map((width) => `${prefix}${width}.webp ${width}w`).join(', '),
  }
}

export function Hero() {
  const { t } = useTranslation()
  const locale = useLocale()
  const { resolved } = useTheme()
  const photo = photoSets[resolved]
  const { data: settings = DEFAULT_SETTINGS, isPlaceholderData } = useSettings()
  const { data: banners } = useBanners()
  const { data: payments } = usePaymentMethods()
  const { data: zones } = useDeliveryZones()
  const [selectedBanner, setSelectedBanner] = useState<string>()
  const hero = storefrontHeroSettings(settings.appearance.hero)
  const title = tr(hero.title, locale)
  const subtitle = tr(hero.subtitle, locale)
  const brandPosition = title.indexOf(heroBrand)
  const commerce = settings.commerce
  const heroBanners = (banners ?? []).filter((banner) => banner.placement === 'hero')
  const current = heroBanners.find((banner) => banner.id === selectedBanner) ?? heroBanners[0]

  const storePickup =
    !isPlaceholderData &&
    commerce.pickupEnabled &&
    payments?.some((method) => method.isEnabled && method.deliveryMethods.includes('store_pickup'))
  const cashOnDelivery =
    !isPlaceholderData &&
    commerce.homeDeliveryEnabled &&
    zones?.some((zone) => zone.isActive) &&
    payments?.some(
      (method) =>
        method.code === 'cash_on_delivery' &&
        method.isEnabled &&
        method.deliveryMethods.includes('home_delivery'),
    )

  return (
    <section className="storefront-hero bg-background text-foreground border-b">
      <div className="container-page grid gap-5 py-6 sm:gap-6 sm:py-7 md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:items-center md:gap-8 lg:gap-12 lg:py-8 xl:gap-16">
        <div className="motion-safe:animate-fade-up min-w-0 [animation-duration:300ms]">
          <h1 className="max-w-[25ch] text-[clamp(1.65rem,3.5vw,2.75rem)] leading-[1.16] font-bold tracking-tight text-balance wrap-anywhere rtl:leading-[1.25] rtl:tracking-normal">
            {brandPosition < 0 ? (
              title
            ) : (
              <>
                {title.slice(0, brandPosition)}
                <bdi dir="ltr" lang="en" className="text-primary font-sans whitespace-nowrap">
                  {heroBrand}
                </bdi>
                {title.slice(brandPosition + heroBrand.length)}
              </>
            )}
          </h1>
          {subtitle && (
            <p className="text-muted-foreground mt-3 max-w-[54ch] text-sm leading-relaxed text-pretty wrap-anywhere sm:text-base">
              {subtitle}
            </p>
          )}
          {(commerce.homeDeliveryEnabled || commerce.pickupEnabled) && (
            <div className="@container mt-4 min-h-5">
              {(cashOnDelivery || storePickup) && (
                <ul className="text-foreground flex w-fit max-w-full flex-col gap-2 text-xs leading-snug font-medium lg:text-sm @min-[22rem]:flex-row">
                  {cashOnDelivery && (
                    <li className="bg-card flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 wrap-anywhere">
                      <span className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-md">
                        <BanknoteIcon className="size-4" aria-hidden />
                      </span>
                      {t('home.hero.cashOnDelivery')}
                    </li>
                  )}
                  {storePickup && (
                    <li className="bg-card flex min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 wrap-anywhere">
                      <span className="bg-primary/10 text-primary grid size-7 shrink-0 place-items-center rounded-md">
                        <StoreIcon className="size-4" aria-hidden />
                      </span>
                      {t('home.hero.pickup')}
                    </li>
                  )}
                </ul>
              )}
            </div>
          )}
        </div>

        <div className="mx-auto w-full max-w-[34rem] min-w-0 md:max-w-none">
          <div className="storefront-hero-media border-border/70 bg-card aspect-[3/2] overflow-hidden rounded-2xl border">
            <img
              src={current?.imageUrl || photo.src}
              srcSet={current?.imageUrl ? undefined : photo.srcSet}
              sizes={current?.imageUrl ? undefined : photoSizes}
              alt={current?.imageUrl ? tr(current.title, locale) : t('home.hero.photoAlt')}
              width={1440}
              height={960}
              fetchPriority="high"
              className="block size-full object-contain"
            />
          </div>
          {heroBanners.length > 1 && (
            <div className="flex flex-wrap justify-center">
              {heroBanners.map((banner, i) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => setSelectedBanner(banner.id)}
                  aria-label={t('home.hero.slide', { index: i + 1, total: heroBanners.length })}
                  aria-pressed={banner.id === current?.id}
                  className="hover:bg-muted grid size-11 place-items-center rounded-full"
                >
                  <span
                    className={cn(
                      'h-1.5 rounded-full',
                      banner.id === current?.id ? 'bg-primary w-5' : 'bg-muted-foreground w-2',
                    )}
                  />
                </button>
              ))}
            </div>
          )}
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
              'storefront-promo storefront-feature text-foreground group relative flex min-h-52 flex-col justify-end overflow-hidden rounded-2xl border p-6 transition sm:p-8',
              `storefront-feature--${b.tone}`,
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
            {b.imageUrl && <div className="storefront-feature-scrim absolute inset-0" aria-hidden />}
            <div className={cn('relative wrap-anywhere', b.imageUrl && 'bg-card/95 rounded-xl p-3')}>
              <p className="text-xl font-bold sm:text-2xl">{tr(b.title, locale)}</p>
              {b.subtitle && (
                <p className="text-muted-foreground mt-1.5 max-w-md text-sm sm:text-base">
                  {tr(b.subtitle, locale)}
                </p>
              )}
              {b.ctaLabel && (
                <span className="bg-card text-primary mt-4 inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold">
                  {tr(b.ctaLabel, locale)}
                </span>
              )}
            </div>
          </SmartLink>
        ))}
      </div>
    </section>
  )
}
