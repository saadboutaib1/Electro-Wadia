import type { LocalizedText, SiteSettings } from '@/types/domain'
import ar from '../i18n/locales/ar.ts'
import fr from '../i18n/locales/fr.ts'

const heroCopy = (key: 'eyebrow' | 'title' | 'subtitle' | 'catalogue' | 'repair') => ({
  fr: fr.home.hero[key],
  ar: ar.home.hero[key],
})

/**
 * Default business settings — the official ELECTRO WADIA information.
 * These values seed the database (`supabase/migrations/0005_seed_content.sql`)
 * and act as a typed fallback when a key is missing. Everything here is
 * editable from Admin → Paramètres. Unknown information (opening hours,
 * e-mail, social links, map link) is intentionally left empty rather than invented.
 */
export const DEFAULT_SETTINGS: SiteSettings = {
  general: {
    businessName: 'ELECTRO WADIA',
    slogan: { fr: 'Vente • Réparation • Installation', ar: 'بيع • إصلاح • تركيب' },
    description: {
      fr: "ELECTRO WADIA, votre magasin d'informatique et d'électronique à Settat : vente d'ordinateurs portables et de bureau, PC gaming, composants et accessoires, réparation et maintenance informatique, installation de caméras de surveillance, de systèmes d'alarme et services d'électricité générale.",
      ar: 'إلكترو وادية، متجركم للإعلاميات والإلكترونيات بسطات: بيع الحواسيب المحمولة والمكتبية وحواسيب الألعاب والمكونات والإكسسوارات، إصلاح وصيانة الحواسيب، تركيب كاميرات المراقبة وأنظمة الإنذار وخدمات الكهرباء العامة.',
    },
    address: { fr: 'Al Akouas, côté Habibi, Settat, Maroc', ar: 'الأقواس، جهة حبيبي، سطات، المغرب' },
    city: 'Settat',
    mapUrl: null,
    logoUrl: null,
    logoDarkUrl: null,
    logoLightUrl: null,
    appIconUrl: null,
    faviconUrl: null,
    email: null,
    hours: null,
  },
  contact: {
    phones: [
      {
        id: 'phone-1',
        label: { fr: 'Principal', ar: 'الرئيسي' },
        number: '+212620022213',
        hasWhatsApp: true,
      },
      {
        id: 'phone-2',
        label: { fr: 'Secondaire', ar: 'الثانوي' },
        number: '+212762598742',
        hasWhatsApp: true,
      },
    ],
  },
  whatsapp: {
    activeOrderPhoneId: 'phone-1',
    contactPhoneId: 'phone-1',
    floatingButton: true,
    orderingEnabled: true,
    productOrderEnabled: true,
    cartOrderEnabled: true,
    serviceRequestsEnabled: true,
    templates: {
      contact: {
        fr: 'Bonjour {business},\n\nJe souhaite avoir des informations.',
        ar: 'السلام عليكم {business}،\n\nأود الحصول على بعض المعلومات.',
      },
      product: {
        fr: 'Bonjour {business},\n\nJe souhaite commander ce produit :\n\nProduit : {product}\nRéférence : {sku}\nQuantité : {quantity}\nPrix : {price}\n\n{url}\n\nMerci de me confirmer sa disponibilité.',
        ar: 'السلام عليكم {business}،\n\nأود طلب هذا المنتج:\n\nالمنتج: {product}\nالمرجع: {sku}\nالكمية: {quantity}\nالسعر: {price}\n\n{url}\n\nالمرجو تأكيد توفره.',
      },
      cart: {
        fr: 'Bonjour {business},\n\nJe souhaite commander les produits suivants :\n\nRéférence de commande : {reference}\n\n{items}\n\nSous-total : {subtotal}\nLivraison : {delivery}\nTotal : {total}\n\nNom : {name}\nVille : {city}\nMode de réception : {deliveryMethod}\n\nMerci de me confirmer la disponibilité de ma commande.',
        ar: 'السلام عليكم {business}،\n\nأود طلب المنتجات التالية:\n\nمرجع الطلب: {reference}\n\n{items}\n\nالمجموع الفرعي: {subtotal}\nالتوصيل: {delivery}\nالمجموع: {total}\n\nالاسم: {name}\nالمدينة: {city}\nطريقة الاستلام: {deliveryMethod}\n\nالمرجو تأكيد توفر طلبي.',
      },
      repair: {
        fr: 'Bonjour {business},\n\nJe souhaite un devis de réparation.\n\nRéférence : {reference}\nService : {service}\nAppareil : {device}\nMarque / modèle : {brandModel}\nProblème : {problem}\nNom : {name}\n\nMerci.',
        ar: 'السلام عليكم {business}،\n\nأود الحصول على عرض سعر للإصلاح.\n\nالمرجع: {reference}\nالخدمة: {service}\nالجهاز: {device}\nالعلامة / الموديل: {brandModel}\nالمشكل: {problem}\nالاسم: {name}\n\nشكراً.',
      },
      installation: {
        fr: "Bonjour {business},\n\nJe souhaite un devis d'installation.\n\nRéférence : {reference}\nService : {service}\nInstallation : {device}\nDétails : {problem}\nNom : {name}\n\nMerci.",
        ar: 'السلام عليكم {business}،\n\nأود الحصول على عرض سعر للتركيب.\n\nالمرجع: {reference}\nالخدمة: {service}\nالتركيب: {device}\nالتفاصيل: {problem}\nالاسم: {name}\n\nشكراً.',
      },
    },
  },
  appearance: {
    primaryColor: '#2563EB',
    accentColor: '#00BFFF',
    navyColor: '#071323',
    defaultTheme: 'system',
    announcement: {
      enabled: true,
      items: [
        { fr: 'Paiement à la livraison ou en magasin', ar: 'الدفع عند الاستلام أو في المتجر' },
        { fr: 'Commandez facilement via WhatsApp', ar: 'اطلبوا بسهولة عبر واتساب' },
        { fr: 'Réparation & maintenance informatique à Settat', ar: 'إصلاح وصيانة الحواسيب بسطات' },
      ],
    },
    hero: {
      eyebrow: heroCopy('eyebrow'),
      title: heroCopy('title'),
      subtitle: heroCopy('subtitle'),
      primaryCta: { label: heroCopy('catalogue'), href: '/boutique' },
      secondaryCta: { label: heroCopy('repair'), href: '/services/reparation' },
    },
    footerNote: null,
    advantages: [
      {
        icon: 'wrench',
        title: { fr: 'Atelier de réparation', ar: 'ورشة إصلاح' },
        text: {
          fr: 'Diagnostic, réparation et mise à niveau de vos appareils.',
          ar: 'تشخيص وإصلاح وترقية أجهزتكم.',
        },
      },
      {
        icon: 'banknote',
        title: { fr: 'Paiement à la livraison', ar: 'الدفع عند الاستلام' },
        text: {
          fr: 'Aucun paiement en ligne : payez à la réception ou en magasin.',
          ar: 'لا دفع عبر الإنترنت: ادفع عند الاستلام أو في المتجر.',
        },
      },
      {
        icon: 'message-circle',
        title: { fr: 'Conseil sur WhatsApp', ar: 'استشارة عبر واتساب' },
        text: { fr: 'Une question ? Écrivez-nous, nous vous répondons.', ar: 'لديك سؤال؟ راسلنا وسنجيبك.' },
      },
      {
        icon: 'store',
        title: { fr: 'Magasin à Settat', ar: 'متجر بسطات' },
        text: {
          fr: 'Venez voir et tester les produits sur place.',
          ar: 'تفضلوا لمعاينة المنتجات وتجربتها في عين المكان.',
        },
      },
    ],
  },
  commerce: {
    minimumOrderAmount: 0,
    freeDeliveryThreshold: null,
    pickupEnabled: true,
    homeDeliveryEnabled: true,
    pickupInfo: {
      fr: 'Retrait au magasin ELECTRO WADIA — Al Akouas, côté Habibi, Settat. Nous vous contactons lorsque votre commande est prête.',
      ar: 'الاستلام من متجر إلكترو وادية — الأقواس، جهة حبيبي، سطات. نتصل بكم عندما يكون طلبكم جاهزاً.',
    },
    deliveryInstructions: null,
    orderConfirmationMessage: {
      fr: 'Notre équipe vous contactera pour confirmer votre commande avant toute expédition.',
      ar: 'سيتصل بكم فريقنا لتأكيد طلبكم قبل أي إرسال.',
    },
    maxQuantityPerItem: 10,
  },
  social: { facebook: null, instagram: null, tiktok: null, youtube: null, other: [] },
  seo: {
    siteTitle: {
      fr: 'ELECTRO WADIA — Informatique, réparation et installation à Settat',
      ar: 'إلكترو وادية — الإعلاميات والإصلاح والتركيب بسطات',
    },
    metaDescription: {
      fr: "Vente d'ordinateurs portables, PC gaming, composants et accessoires, réparation informatique, caméras de surveillance et alarmes à Settat. Paiement à la livraison, commande via WhatsApp.",
      ar: 'بيع الحواسيب المحمولة وحواسيب الألعاب والمكونات والإكسسوارات، إصلاح الحواسيب، كاميرات المراقبة والإنذار بسطات. الدفع عند الاستلام والطلب عبر واتساب.',
    },
    ogImageUrl: null,
  },
}

/** Refresh known defaults on the storefront while keeping owner-authored copy and saved settings. */
export function storefrontHeroSettings(hero: SiteSettings['appearance']['hero']) {
  const matches = (value: LocalizedText | null | undefined, fr: string, ar: string) =>
    value?.fr === fr && value.ar === ar
  const isOriginal =
    matches(hero.eyebrow, 'Informatique & électronique à Settat', 'الإعلاميات والإلكترونيات بسطات') &&
    matches(
      hero.title,
      'La technologie qui vous accompagne, au quotidien.',
      'التكنولوجيا التي ترافقكم كل يوم.',
    ) &&
    matches(
      hero.subtitle,
      'PC portables, PC gaming, composants et accessoires. Réparation, surveillance et installation par une équipe de proximité.',
      'حواسيب محمولة، حواسيب الألعاب، مكونات وإكسسوارات. إصلاح ومراقبة وتركيب من طرف فريق قريب منكم.',
    ) &&
    hero.primaryCta.href === '/boutique' &&
    matches(hero.primaryCta.label, 'Découvrir la boutique', 'اكتشف المتجر') &&
    hero.secondaryCta?.href === '/services/reparation' &&
    matches(hero.secondaryCta.label, 'Réparer mon PC', 'إصلاح حاسوبي')

  const defaults = DEFAULT_SETTINGS.appearance.hero
  if (isOriginal) return defaults

  return {
    ...hero,
    title: matches(hero.title, 'Votre univers tech, près de chez vous.', 'عالم التكنولوجيا أقرب إليكم.')
      ? defaults.title
      : hero.title,
    subtitle: matches(
      hero.subtitle,
      'PC, gaming, accessoires et services informatiques.',
      'حواسيب، معدات الألعاب، إكسسوارات وخدمات معلوماتية.',
    )
      ? defaults.subtitle
      : hero.subtitle,
  }
}

/** Deep-merges stored settings over defaults so new keys always have a value. */
export function mergeSettings(stored: unknown): SiteSettings {
  const merge = (base: unknown, over: unknown): unknown => {
    if (over === undefined) return base
    if (Array.isArray(base) || Array.isArray(over)) return over ?? base
    if (base && typeof base === 'object' && over && typeof over === 'object') {
      const out: Record<string, unknown> = { ...(base as Record<string, unknown>) }
      for (const [k, v] of Object.entries(over as Record<string, unknown>)) {
        out[k] = merge((base as Record<string, unknown>)[k], v)
      }
      return out
    }
    return over
  }
  return merge(DEFAULT_SETTINGS, stored) as SiteSettings
}
