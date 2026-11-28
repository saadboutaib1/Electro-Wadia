import type { DeliveryMethod, Locale, LocalizedText, PhoneContact, SiteSettings } from '@/types/domain'
import { formatPricePlain } from './format'
import { tr } from './localized'
import { toWhatsAppDigits } from './phone'

/**
 * WhatsApp click-to-chat (free, no Business API).
 * We only build `https://wa.me/<digits>?text=<encoded>` links: the customer
 * always reviews and sends the message themselves inside WhatsApp.
 */
export function buildWhatsAppUrl(e164: string, message?: string): string {
  const base = `https://wa.me/${toWhatsAppDigits(e164)}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

/**
 * Replaces `{placeholder}` tokens.
 * A line whose placeholders are *all* empty is dropped entirely, so
 * "Ville : {city}" disappears when the city is unknown.
 */
export function renderTemplate(
  template: string,
  vars: Record<string, string | number | null | undefined>,
): string {
  return template
    .replace(/\r\n/g, '\n')
    .split('\n')
    .flatMap((line) => {
      let tokens = 0
      let filled = 0
      const rendered = line.replace(/\{(\w+)\}/g, (_, key: string) => {
        tokens++
        const v = vars[key]
        if (v === null || v === undefined || v === '') return ''
        filled++
        return String(v)
      })
      if (tokens > 0 && filled === 0) return []
      return [rendered.trimEnd()]
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function findPhone(settings: SiteSettings, id: string | null): PhoneContact | null {
  const phones = settings.contact.phones
  return phones.find((p) => p.id === id) ?? phones.find((p) => p.hasWhatsApp) ?? phones[0] ?? null
}

export const orderPhone = (s: SiteSettings) => findPhone(s, s.whatsapp.activeOrderPhoneId)
export const contactPhone = (s: SiteSettings) => findPhone(s, s.whatsapp.contactPhoneId)

export interface WhatsAppCartLine {
  name: LocalizedText
  quantity: number
  unitPrice: number | null
  sku?: string
}

const LABELS = {
  fr: { product: 'Produit', qty: 'Quantité', price: 'Prix', ref: 'Réf.', onRequest: 'Prix sur demande' },
  ar: { product: 'المنتج', qty: 'الكمية', price: 'السعر', ref: 'المرجع', onRequest: 'السعر عند الطلب' },
}

export function formatCartLines(lines: WhatsAppCartLine[], locale: Locale): string {
  const l = LABELS[locale]
  return lines
    .map((line) =>
      [
        `${l.product} : ${tr(line.name, locale)}${line.sku ? ` (${l.ref} ${line.sku})` : ''}`,
        `${l.qty} : ${line.quantity}`,
        `${l.price} : ${line.unitPrice == null ? l.onRequest : formatPricePlain(line.unitPrice)}`,
      ].join('\n'),
    )
    .join('\n\n')
}

export function deliveryMethodLabel(method: DeliveryMethod, locale: Locale): string {
  if (locale === 'ar') return method === 'home_delivery' ? 'التوصيل إلى المنزل' : 'الاستلام من المتجر'
  return method === 'home_delivery' ? 'Livraison à domicile' : 'Retrait en magasin'
}

export interface CartMessageInput {
  reference: string | null
  lines: WhatsAppCartLine[]
  subtotal: number
  deliveryFee: number | null
  total: number
  customerName?: string | null
  city?: string | null
  deliveryMethod?: DeliveryMethod | null
}

export function buildCartMessage(settings: SiteSettings, input: CartMessageInput, locale: Locale): string {
  return renderTemplate(tr(settings.whatsapp.templates.cart, locale), {
    business: settings.general.businessName,
    reference: input.reference,
    items: formatCartLines(input.lines, locale),
    subtotal: formatPricePlain(input.subtotal),
    delivery: input.deliveryFee == null ? null : formatPricePlain(input.deliveryFee),
    total: formatPricePlain(input.total),
    name: input.customerName,
    city: input.city,
    deliveryMethod: input.deliveryMethod ? deliveryMethodLabel(input.deliveryMethod, locale) : null,
  })
}

export function buildProductMessage(
  settings: SiteSettings,
  p: { name: LocalizedText; sku: string; price: number | null; quantity: number; url: string },
  locale: Locale,
): string {
  return renderTemplate(tr(settings.whatsapp.templates.product, locale), {
    business: settings.general.businessName,
    product: tr(p.name, locale),
    sku: p.sku,
    quantity: p.quantity,
    price: p.price == null ? LABELS[locale].onRequest : formatPricePlain(p.price),
    url: p.url,
  })
}

export interface ServiceMessageVars {
  service?: string | null
  device?: string | null
  brandModel?: string | null
  problem?: string | null
  name?: string | null
  reference?: string | null
}

export function buildServiceMessage(
  settings: SiteSettings,
  kind: 'repair' | 'installation',
  vars: ServiceMessageVars,
  locale: Locale,
): string {
  const tpl =
    kind === 'repair' ? settings.whatsapp.templates.repair : settings.whatsapp.templates.installation
  return renderTemplate(tr(tpl, locale), { business: settings.general.businessName, ...vars })
}

export function buildContactMessage(settings: SiteSettings, locale: Locale): string {
  return renderTemplate(tr(settings.whatsapp.templates.contact, locale), {
    business: settings.general.businessName,
  })
}

/** Template placeholders documented in the admin WhatsApp settings. */
export const TEMPLATE_PLACEHOLDERS: Record<keyof SiteSettings['whatsapp']['templates'], string[]> = {
  contact: ['business'],
  product: ['business', 'product', 'sku', 'quantity', 'price', 'url'],
  cart: ['business', 'reference', 'items', 'subtotal', 'delivery', 'total', 'name', 'city', 'deliveryMethod'],
  repair: ['business', 'reference', 'service', 'device', 'brandModel', 'problem', 'name'],
  installation: ['business', 'reference', 'service', 'device', 'brandModel', 'problem', 'name'],
}
