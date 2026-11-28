import { useLocation } from 'react-router'
import { env } from '@/config/env'
import { useSiteSettings } from '@/hooks/queries'
import { useLocale } from '@/i18n'
import { tr } from '@/lib/localized'

interface SeoProps {
  title?: string
  description?: string
  image?: string | null
  type?: 'website' | 'product'
  noindex?: boolean
  /** JSON-LD structured data object(s). */
  jsonLd?: object | object[]
}

/**
 * Per-page metadata using React 19 native <title>/<meta> hoisting.
 * Static pages are additionally prerendered with metadata at build time
 * (scripts/postbuild.mjs) for crawlers that don't execute JavaScript.
 */
export function Seo({ title, description, image, type = 'website', noindex, jsonLd }: SeoProps) {
  const settings = useSiteSettings()
  const locale = useLocale()
  const { pathname } = useLocation()
  const siteTitle = tr(settings.seo.siteTitle, locale)
  const fullTitle = title ? `${title} | ${settings.general.businessName}` : siteTitle
  const desc = (description || tr(settings.seo.metaDescription, locale)).slice(0, 300)
  const canonical = `${env.siteUrl}${pathname === '/' ? '' : pathname}`
  const og =
    image && !image.startsWith('art:') ? image : settings.seo.ogImageUrl || `${env.siteUrl}/og-image.png`
  const ld = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : []

  return (
    <>
      <title>{fullTitle}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={canonical} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      <meta property="og:site_name" content={settings.general.businessName} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={desc} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={og} />
      <meta property="og:locale" content={locale === 'ar' ? 'ar_MA' : 'fr_MA'} />
      <meta name="twitter:card" content="summary_large_image" />
      {ld.map((obj, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(obj).replace(/</g, '\\u003c')}
        </script>
      ))}
    </>
  )
}
