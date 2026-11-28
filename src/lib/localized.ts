import type { Locale, LocalizedText } from '@/types/domain'

/** Returns the text for `locale`, falling back to French. */
export function tr(text: LocalizedText | null | undefined, locale: Locale): string {
  if (!text) return ''
  if (locale === 'ar') {
    const ar = text.ar?.trim()
    if (ar) return ar
  }
  return text.fr
}

export function lt(fr: string, ar?: string | null): LocalizedText {
  return { fr, ar: ar ?? null }
}

/** Case/diacritic-insensitive normalisation used for search (FR + AR). */
export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ً-ٰٟ]/g, '') // Arabic diacritics (tashkeel)
    .replace(/[أإآ]/g, 'ا') // أ إ آ → ا
    .replace(/ة/g, 'ه') // ة → ه
    .replace(/ى/g, 'ي') // ى → ي
    .toLowerCase()
    .trim()
}
