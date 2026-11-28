import type { Locale } from '@/types/domain'

// Space-grouped thousands with Latin digits ("1 380 DH"), as commonly written in Moroccan retail,
// for both languages. (CLDR 'fr-MA' uses dots: "1.380", easily misread as a decimal price.)
const grouped = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2, minimumFractionDigits: 0 })
const nf = { fr: grouped, ar: grouped }

const clean = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ')

/** Formats a MAD amount, e.g. "7 499 DH" (fr) / "7 499 درهم" (ar). */
export function formatPrice(amount: number, locale: Locale = 'fr'): string {
  const n = clean(nf[locale].format(amount))
  return locale === 'ar' ? `${n} درهم` : `${n} DH`
}

/** Plain-text price for WhatsApp messages (latin digits + DH). */
export function formatPricePlain(amount: number): string {
  return `${clean(nf.fr.format(amount))} DH`
}

export function formatDate(iso: string, locale: Locale = 'fr', withTime = false): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-MA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(iso))
}

export function formatNumber(n: number, locale: Locale = 'fr'): string {
  return clean(nf[locale].format(n))
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`
}
