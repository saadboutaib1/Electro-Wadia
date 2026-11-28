import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next, useTranslation } from 'react-i18next'
import type { Locale } from '@/types/domain'
import ar from './locales/ar'
import fr from './locales/fr'

export const LANG_STORAGE_KEY = 'ew-lang'
export const SUPPORTED_LOCALES: Locale[] = ['fr', 'ar']

export function applyDocumentLocale(lng: string) {
  const locale: Locale = lng.startsWith('ar') ? 'ar' : 'fr'
  const el = document.documentElement
  el.lang = locale
  el.dir = locale === 'ar' ? 'rtl' : 'ltr'
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      // The 'admin' namespace is added by the lazily-loaded admin bundle (see src/admin/admin-i18n.ts).
      fr: { translation: fr },
      ar: { translation: ar },
    },
    ns: ['translation', 'admin'],
    defaultNS: 'translation',
    fallbackLng: 'fr',
    supportedLngs: SUPPORTED_LOCALES,
    nonExplicitSupportedLngs: true,
    load: 'languageOnly',
    // French is the primary language: only an explicit, persisted choice switches to Arabic.
    detection: {
      order: ['querystring', 'localStorage'],
      lookupQuerystring: 'lang',
      lookupLocalStorage: LANG_STORAGE_KEY,
      caches: ['localStorage'],
    },
    interpolation: { escapeValue: false },
    returnNull: false,
  })

applyDocumentLocale(i18n.resolvedLanguage ?? 'fr')
i18n.on('languageChanged', applyDocumentLocale)

export function useLocale(): Locale {
  const { i18n: inst } = useTranslation()
  return (inst.resolvedLanguage ?? inst.language).startsWith('ar') ? 'ar' : 'fr'
}

export default i18n
