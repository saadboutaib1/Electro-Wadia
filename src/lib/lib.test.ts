import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '@/config/default-settings'
import type { DeliveryZone, Product } from '@/types/domain'
import { contrastRatio, isAccessibleButtonColor, isHexColor, readableOn } from './colors'
import { toCsv } from './csv'
import { normalizeSearch, tr } from './localized'
import { parseBlocks, parseFaq } from './markdown'
import { canTransition, stockActionFor } from './order-status'
import { formatMoroccanPhone, isValidMoroccanPhone, normalizeMoroccanPhone, toWhatsAppDigits } from './phone'
import {
  computeDeliveryFee,
  computeTotals,
  discountPercent,
  effectivePrice,
  isPromoActive,
  isPurchasable,
  maxOrderable,
  remainingForFreeDelivery,
  stockState,
} from './pricing'
import { slugify } from './utils'
import { buildCartMessage, buildWhatsAppUrl, orderPhone, renderTemplate } from './whatsapp'

const product = (p: Partial<Product> = {}): Product => ({
  id: 'p1',
  slug: 'p1',
  sku: 'SKU1',
  brandId: null,
  categoryId: 'c1',
  name: { fr: 'Produit', ar: 'منتج' },
  shortDescription: null,
  description: null,
  images: [],
  price: 1000,
  priceOnRequest: false,
  promoPrice: null,
  promoStartsAt: null,
  promoEndsAt: null,
  stock: 10,
  lowStockThreshold: 3,
  availabilityMode: 'auto',
  condition: 'new',
  warranty: null,
  specs: [],
  isFeatured: false,
  isNewArrival: false,
  status: 'published',
  salesCount: 0,
  seoTitle: null,
  seoDescription: null,
  isDemo: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...p,
})

const zone = (z: Partial<DeliveryZone> = {}): DeliveryZone => ({
  id: 'z1',
  city: { fr: 'Settat' },
  fee: 20,
  freeThreshold: null,
  estimatedDelay: null,
  isActive: true,
  sortOrder: 0,
  ...z,
})

describe('pricing', () => {
  it('applies an active promotion and computes a real, rounded-down discount', () => {
    const p = product({ price: 999, promoPrice: 666 })
    expect(isPromoActive(p)).toBe(true)
    expect(effectivePrice(p)).toBe(666)
    expect(discountPercent(p)).toBe(33)
  })

  it('ignores invalid, future or expired promotions', () => {
    expect(effectivePrice(product({ promoPrice: 1200 }))).toBe(1000)
    expect(effectivePrice(product({ promoPrice: 800, promoStartsAt: '2999-01-01T00:00:00Z' }))).toBe(1000)
    expect(effectivePrice(product({ promoPrice: 800, promoEndsAt: '2000-01-01T00:00:00Z' }))).toBe(1000)
  })

  it('handles "prix sur demande"', () => {
    const p = product({ price: null, priceOnRequest: true })
    expect(effectivePrice(p)).toBeNull()
    expect(discountPercent(p)).toBeNull()
    expect(isPurchasable(p)).toBe(false)
  })

  it('derives stock state and orderable quantity', () => {
    expect(stockState(product({ stock: 10 }))).toBe('in_stock')
    expect(stockState(product({ stock: 2 }))).toBe('low_stock')
    expect(stockState(product({ stock: 0 }))).toBe('out_of_stock')
    expect(stockState(product({ stock: 0, availabilityMode: 'on_order' }))).toBe('on_order')
    expect(stockState(product({ availabilityMode: 'unavailable' }))).toBe('unavailable')
    expect(maxOrderable(product({ stock: 4 }), 10)).toBe(4)
    expect(maxOrderable(product({ stock: 40 }), 10)).toBe(10)
    expect(maxOrderable(product({ stock: 0 }), 10)).toBe(0)
    expect(maxOrderable(product({ status: 'draft' }), 10)).toBe(0)
  })

  it('computes delivery fees with zone and global free thresholds', () => {
    expect(
      computeDeliveryFee({ method: 'store_pickup', zone: zone(), subtotal: 10, globalFreeThreshold: null }),
    ).toBe(0)
    expect(
      computeDeliveryFee({ method: 'home_delivery', zone: zone(), subtotal: 10, globalFreeThreshold: null }),
    ).toBe(20)
    expect(
      computeDeliveryFee({ method: 'home_delivery', zone: zone(), subtotal: 500, globalFreeThreshold: 500 }),
    ).toBe(0)
    expect(
      computeDeliveryFee({
        method: 'home_delivery',
        zone: zone({ freeThreshold: 1000 }),
        subtotal: 500,
        globalFreeThreshold: 100,
      }),
    ).toBe(20)
    expect(remainingForFreeDelivery(300, zone({ freeThreshold: 1000 }), null)).toBe(700)
    expect(remainingForFreeDelivery(300, null, null)).toBeNull()
  })

  it('computes totals without floating point noise', () => {
    const t = computeTotals(
      [
        { unitPrice: 0.1, quantity: 3 },
        { unitPrice: 199.99, quantity: 2 },
      ],
      { method: 'home_delivery', zone: zone(), globalFreeThreshold: null },
    )
    expect(t).toEqual({ subtotal: 400.28, deliveryFee: 20, total: 420.28 })
    expect(
      computeTotals([], { method: 'home_delivery', zone: zone(), globalFreeThreshold: null }).total,
    ).toBe(0)
  })
})

describe('phone', () => {
  it('normalises Moroccan numbers to E.164', () => {
    expect(normalizeMoroccanPhone('06 20 02 22 13')).toBe('+212620022213')
    expect(normalizeMoroccanPhone('0762-59-87-42')).toBe('+212762598742')
    expect(normalizeMoroccanPhone('+212 6 20 02 22 13')).toBe('+212620022213')
    expect(normalizeMoroccanPhone('00212620022213')).toBe('+212620022213')
    expect(isValidMoroccanPhone('0812345678')).toBe(false)
    expect(isValidMoroccanPhone('12345')).toBe(false)
  })
  it('formats and converts for wa.me', () => {
    expect(formatMoroccanPhone('+212620022213')).toBe('06 20 02 22 13')
    expect(toWhatsAppDigits('+212620022213')).toBe('212620022213')
  })
})

describe('whatsapp', () => {
  it('builds properly encoded wa.me links', () => {
    const url = buildWhatsAppUrl('+212620022213', 'Bonjour & merci\nTotal : 1 000 DH')
    expect(url.startsWith('https://wa.me/212620022213?text=')).toBe(true)
    expect(decodeURIComponent(url.split('text=')[1] ?? '')).toBe('Bonjour & merci\nTotal : 1 000 DH')
    expect(url).not.toContain(' ')
  })

  it('drops lines whose placeholders are all empty', () => {
    expect(renderTemplate('A : {a}\nB : {b}\nFin', { a: 'x', b: null })).toBe('A : x\nFin')
  })

  it('uses the configured active ordering number (never hardcoded)', () => {
    const s = structuredClone(DEFAULT_SETTINGS)
    expect(orderPhone(s)?.number).toBe('+212620022213')
    s.whatsapp.activeOrderPhoneId = 'phone-2'
    expect(orderPhone(s)?.number).toBe('+212762598742')
  })

  it('renders the cart message in French and Arabic', () => {
    const input = {
      reference: 'EW-260101-ABC123',
      lines: [{ name: { fr: 'SSD 1 To', ar: 'قرص 1 تيرا' }, quantity: 2, unitPrice: 690 }],
      subtotal: 1380,
      deliveryFee: 0,
      total: 1380,
      customerName: 'Sara',
      city: 'Settat',
      deliveryMethod: 'home_delivery' as const,
    }
    const fr = buildCartMessage(DEFAULT_SETTINGS, input, 'fr')
    expect(fr).toContain('Référence de commande : EW-260101-ABC123')
    expect(fr).toContain('Produit : SSD 1 To')
    expect(fr).toContain('Quantité : 2')
    expect(fr).toContain('Total : 1 380 DH')
    expect(fr).toContain('Mode de réception : Livraison à domicile')
    const ar = buildCartMessage(DEFAULT_SETTINGS, input, 'ar')
    expect(ar).toContain('قرص 1 تيرا')
    expect(ar).toContain('التوصيل إلى المنزل')
  })
})

describe('localized & search', () => {
  it('falls back to French when Arabic is missing', () => {
    expect(tr({ fr: 'Bonjour', ar: '' }, 'ar')).toBe('Bonjour')
    expect(tr({ fr: 'Bonjour', ar: 'مرحبا' }, 'ar')).toBe('مرحبا')
  })
  it('normalises accents and Arabic letter variants', () => {
    expect(normalizeSearch('Écran Réparé')).toBe('ecran repare')
    expect(normalizeSearch('أَحمد')).toBe(normalizeSearch('احمد'))
    expect(slugify('Cartes Mères & RAM')).toBe('cartes-meres-ram')
  })
})

describe('markdown (safe)', () => {
  it('parses headings, lists and paragraphs without HTML', () => {
    const blocks = parseBlocks('## Titre\nTexte <script>alert(1)</script>\n\n- un\n- deux')
    expect(blocks).toEqual([
      { type: 'h2', text: 'Titre' },
      { type: 'p', text: 'Texte <script>alert(1)</script>' },
      { type: 'ul', items: ['un', 'deux'] },
    ])
  })
  it('splits FAQ into questions', () => {
    expect(parseFaq('### Q1\nR1\n### Q2\nR2')).toEqual([
      { question: 'Q1', answer: 'R1' },
      { question: 'Q2', answer: 'R2' },
    ])
  })
})

describe('colors', () => {
  it('validates hex colours and WCAG contrast', () => {
    expect(isHexColor('#2563EB')).toBe(true)
    expect(isHexColor('red')).toBe(false)
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(readableOn('#071323')).toBe('#ffffff')
    expect(isAccessibleButtonColor('#2563EB')).toBe(true)
    expect(isAccessibleButtonColor('#888888')).toBe(false)
  })
})

describe('order status rules', () => {
  it('allows only valid transitions', () => {
    expect(canTransition('pending', 'confirmed')).toBe(true)
    expect(canTransition('delivered', 'pending')).toBe(false)
    expect(canTransition('returned', 'pending')).toBe(false)
  })
  it('deducts and restores stock exactly once', () => {
    expect(stockActionFor('confirmed', false)).toBe('deduct')
    expect(stockActionFor('preparing', true)).toBeNull()
    expect(stockActionFor('cancelled', true)).toBe('restore')
    expect(stockActionFor('cancelled', false)).toBeNull()
    expect(stockActionFor('returned', true)).toBe('restore')
  })
})

describe('csv', () => {
  it('escapes separators and neutralises spreadsheet formulas', () => {
    expect(toCsv([['a;b', '=HYPERLINK("x")', 'ok']])).toBe('"a;b";"\'=HYPERLINK(""x"")";ok')
  })
})
