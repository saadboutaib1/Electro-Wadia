import i18n from '@/i18n'
import adminAr from '@/i18n/locales/admin-ar'
import adminFr from '@/i18n/locales/admin-fr'

/**
 * Registers the `admin` translation namespace. Imported only by the lazily
 * loaded admin bundle, so storefront visitors never download admin strings.
 */
i18n.addResourceBundle('fr', 'admin', adminFr, true, true)
i18n.addResourceBundle('ar', 'admin', adminAr, true, true)
