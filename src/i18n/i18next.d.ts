import 'i18next'
import type { AdminTranslationShape } from './locales/admin-fr'
import type { TranslationShape } from './locales/fr'

/**
 * Typed translation keys: a missing or misspelt key fails type-checking.
 * The widened "shape" types are used (instead of the literal `as const`
 * objects) so interpolation values may be numbers as well as strings.
 */
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'translation'
    resources: {
      translation: TranslationShape
      admin: AdminTranslationShape
    }
    returnNull: false
  }
}
