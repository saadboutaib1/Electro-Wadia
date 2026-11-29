import { Fragment } from 'react'
import { useTranslation } from 'react-i18next'
import { Hero, PromoBanners } from '@/components/home/hero'
import {
  AdvantagesSection,
  CategoriesSection,
  ContactSection,
  ProductRail,
  ServicesSection,
} from '@/components/home/sections'
import { Seo } from '@/components/seo'
import { env } from '@/config/env'
import { INITIAL_HOME_SECTIONS } from '@/config/initial-content'
import { useHomeSections, useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'
import type { HomeSection, SiteSettings } from '@/types/domain'

/** Organization / LocalBusiness structured data — only real, configured facts. */
function localBusinessJsonLd(s: SiteSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ComputerStore',
    name: s.general.businessName,
    slogan: s.general.slogan.fr,
    description: s.general.description.fr,
    url: env.siteUrl,
    telephone: s.contact.phones.map((p) => p.number),
    ...(s.general.email ? { email: s.general.email } : {}),
    logo: s.general.logoLightUrl || s.general.logoUrl || `${env.siteUrl}/branding/logo-light.png`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Al Akouas, côté Habibi',
      addressLocality: s.general.city,
      addressCountry: 'MA',
    },
    ...(s.general.mapUrl ? { hasMap: s.general.mapUrl } : {}),
    paymentAccepted: 'Cash',
    currenciesAccepted: 'MAD',
    areaServed: s.general.city,
    sameAs: [s.social.facebook, s.social.instagram, s.social.tiktok, s.social.youtube].filter(Boolean),
  }
}

export default function HomePage() {
  const { t } = useTranslation()
  const locale = useLocale()
  const settings = useSiteSettings()
  const { data } = useHomeSections()
  const sections = data ?? INITIAL_HOME_SECTIONS

  const titleOf = (s: HomeSection, fallback: string) => tr(s.title, locale) || fallback
  const subOf = (s: HomeSection, fallback: string) => tr(s.subtitle, locale) || fallback

  const render = (s: HomeSection) => {
    switch (s.key) {
      case 'categories':
        return (
          <CategoriesSection
            title={titleOf(s, t('home.categoriesTitle'))}
            subtitle={subOf(s, t('home.categoriesSubtitle'))}
          />
        )
      case 'featured':
        return (
          <ProductRail
            title={titleOf(s, t('home.featuredTitle'))}
            subtitle={subOf(s, t('home.featuredSubtitle'))}
            query={{ featuredOnly: true, sort: 'popular' }}
            href="/boutique"
          />
        )
      case 'promotions':
        return (
          <ProductRail
            title={titleOf(s, t('home.promoTitle'))}
            subtitle={subOf(s, t('home.promoSubtitle'))}
            query={{ promoOnly: true }}
            href="/promotions"
          />
        )
      case 'best_sellers':
        // Based on real sales data only: products with no recorded sales are excluded.
        return (
          <ProductRail
            title={titleOf(s, t('home.bestSellersTitle'))}
            subtitle={subOf(s, t('home.bestSellersSubtitle'))}
            query={{ sort: 'popular' }}
            filter={(p) => p.salesCount > 0}
            href="/boutique?tri=popular"
          />
        )
      case 'new_arrivals':
        return (
          <ProductRail
            title={titleOf(s, t('home.newTitle'))}
            subtitle={subOf(s, t('home.newSubtitle'))}
            query={{ newOnly: true }}
            href="/nouveautes"
          />
        )
      case 'gaming':
        return (
          <ProductRail
            title={titleOf(s, t('home.gamingTitle'))}
            subtitle={subOf(s, t('home.gamingSubtitle'))}
            query={{ categorySlug: s.categorySlug ?? 'pc-gaming' }}
            href={`/categorie/${s.categorySlug ?? 'pc-gaming'}`}
          />
        )
      case 'laptops':
        return (
          <ProductRail
            title={titleOf(s, t('home.laptopsTitle'))}
            subtitle={subOf(s, t('home.laptopsSubtitle'))}
            query={{ categorySlug: s.categorySlug ?? 'pc-portables' }}
            href={`/categorie/${s.categorySlug ?? 'pc-portables'}`}
          />
        )
      case 'accessories':
        return (
          <ProductRail
            title={titleOf(s, t('home.accessoriesTitle'))}
            subtitle={subOf(s, t('home.accessoriesSubtitle'))}
            query={{ categorySlug: s.categorySlug ?? 'accessoires-informatiques' }}
            href={`/categorie/${s.categorySlug ?? 'accessoires-informatiques'}`}
          />
        )
      case 'repair':
        return (
          <ServicesSection
            kind="repair"
            title={titleOf(s, t('home.repairTitle'))}
            subtitle={subOf(s, t('home.repairSubtitle'))}
          />
        )
      case 'surveillance':
        return (
          <ServicesSection
            kind="surveillance"
            title={titleOf(s, t('home.surveillanceTitle'))}
            subtitle={subOf(s, t('home.surveillanceSubtitle'))}
          />
        )
      case 'advantages':
        return <AdvantagesSection title={titleOf(s, t('home.advantagesTitle'))} />
      case 'contact':
        return (
          <ContactSection
            title={titleOf(s, t('home.contactTitle'))}
            subtitle={subOf(s, t('home.contactSubtitle'))}
          />
        )
      default:
        return null
    }
  }

  const visible = sections.filter((s) => s.isVisible).sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <>
      <Seo jsonLd={localBusinessJsonLd(settings)} />
      <Hero />
      {visible.map((s, i) => (
        <Fragment key={s.key}>
          {render(s)}
          {i === 0 && <PromoBanners />}
        </Fragment>
      ))}
    </>
  )
}
