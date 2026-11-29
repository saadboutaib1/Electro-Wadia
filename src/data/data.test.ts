import { beforeEach, describe, expect, it } from 'vitest'
import { cart, cartStore } from '@/features/cart/cart-store'
import { compare, compareStore, MAX_COMPARE } from '@/features/lists/lists-store'
import { paramsFromQuery, queryFromParams } from '@/lib/catalog-url'
import { maxOrderable } from '@/lib/pricing'
import { uuid } from '@/lib/utils'
import { buildSuggestions, computeFacets, queryProducts } from './catalog-query'
import { demoAdmin, demoStorefront, resetDemoDatabase } from './demo/demo-repository'
import { DEMO_BRANDS, DEMO_PRODUCTS } from './demo/seed'
import { INITIAL_CATEGORIES } from '@/config/initial-content'
import { OrderError } from './repository'

const products = DEMO_PRODUCTS

describe('catalog query engine', () => {
  it('includes subcategories when filtering by a parent category', () => {
    const res = queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, {
      categorySlug: 'composants-informatiques',
      pageSize: 100,
    })
    const catIds = new Set(res.items.map((p) => p.categoryId))
    expect(catIds.has('cat-ram')).toBe(true)
    expect(catIds.has('cat-gpu')).toBe(true)
  })

  it('searches in French and Arabic, accent-insensitively', () => {
    expect(
      queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, { search: 'ecran' }).total,
    ).toBeGreaterThan(0)
    expect(
      queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, { search: 'شاشة' }).total,
    ).toBeGreaterThan(0)
    expect(
      queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, { search: 'DEMO-10' }).total,
    ).toBeGreaterThan(0)
  })

  it('filters by spec, price and stock; sorts by price', () => {
    const res = queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, {
      categorySlug: 'pc-portables',
      specs: { ram_size: ['16 Go'] },
      pageSize: 100,
    })
    expect(res.items.every((p) => p.specs.some((s) => s.key === 'ram_size' && s.value === '16 Go'))).toBe(
      true,
    )
    const sorted = queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, {
      sort: 'price_asc',
      minPrice: 200,
      maxPrice: 1000,
      inStockOnly: true,
      pageSize: 100,
    })
    const prices = sorted.items.map((p) => p.promoPrice ?? p.price ?? 0)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(sorted.items.every((p) => p.stock > 0)).toBe(true)
  })

  it('computes facets and suggestions', () => {
    const f = computeFacets(products, INITIAL_CATEGORIES, DEMO_BRANDS, { categorySlug: 'pc-portables' })
    expect(f.brands.length).toBeGreaterThan(1)
    expect(f.priceRange.max).toBeGreaterThan(f.priceRange.min)
    const s = buildSuggestions(products, INITIAL_CATEGORIES, DEMO_BRANDS, 'chargeur')
    expect(s.some((x) => x.kind === 'product')).toBe(true)
    expect(buildSuggestions(products, INITIAL_CATEGORIES, DEMO_BRANDS, 'c')).toEqual([])
  })

  it('ranks an exact SKU before a popular description match and normalizes capacity units', () => {
    const exact = products.find((p) => p.sku === 'DEMO-1007')!
    const descriptionMatch = {
      ...exact,
      id: 'description-match',
      sku: 'OTHER',
      shortDescription: { fr: exact.sku, ar: null },
      salesCount: exact.salesCount + 1000,
    }
    expect(
      queryProducts([descriptionMatch, exact], INITIAL_CATEGORIES, DEMO_BRANDS, {
        search: exact.sku.toLowerCase(),
        pageSize: 1,
      }).items[0]?.id,
    ).toBe(exact.id)
    expect(
      queryProducts(products, INITIAL_CATEGORIES, DEMO_BRANDS, { search: '16GB أوربكس' }).items,
    ).toEqual(expect.arrayContaining([expect.objectContaining({ slug: 'orbix-probook-14-i7' })]))
  })

  it('round-trips filters through the URL', () => {
    const q = {
      search: 'pc',
      brandSlugs: ['orbix'],
      minPrice: 100,
      conditions: ['new' as const],
      inStockOnly: true,
      sort: 'price_asc' as const,
      page: 2,
      specs: { ram_size: ['16 Go', '32 Go'] },
    }
    expect(queryFromParams(paramsFromQuery(q))).toEqual({ ...q, maxPrice: undefined, promoOnly: undefined })
  })
})

describe('cart & lists stores', () => {
  beforeEach(() => {
    cartStore.set({ lines: [] })
    compareStore.set([])
  })

  it('never exceeds available stock', () => {
    const p = products.find(
      (x) => x.stock > 0 && x.stock < 10 && x.price != null,
    ) as (typeof products)[number]
    const max = maxOrderable(p, 10)
    cart.add(p, 99, max)
    expect(cartStore.get().lines[0]?.quantity).toBe(max)
    cart.add(p, 1, max)
    expect(cartStore.get().lines[0]?.quantity).toBe(max)
  })

  it('limits comparison to 4 products', () => {
    for (let i = 0; i < MAX_COMPARE; i++) expect(compare.toggle(`id-${i}`)).toBe('added')
    expect(compare.toggle('id-x')).toBe('full')
    expect(compare.toggle('id-0')).toBe('removed')
  })
})

describe('demo backend (mirrors server rules)', () => {
  beforeEach(() => {
    localStorage.clear()
    resetDemoDatabase()
  })

  const base = (items: { productId: string; quantity: number }[]) => ({
    idempotencyKey: uuid(),
    source: 'website' as const,
    customerName: 'Client Test',
    customerPhone: '0612345678',
    deliveryMethod: 'store_pickup' as const,
    deliveryZoneId: null,
    address: null,
    notes: null,
    paymentMethod: 'pay_in_store' as const,
    locale: 'fr' as const,
    items,
  })

  it('recomputes prices server-side and is idempotent', async () => {
    const p = products.find((x) => x.promoPrice != null && x.stock > 2) as (typeof products)[number]
    const input = base([{ productId: p.id, quantity: 2 }])
    const r1 = await demoStorefront.createOrder(input)
    expect(r1.subtotal).toBe((p.promoPrice as number) * 2)
    const r2 = await demoStorefront.createOrder(input)
    expect(r2.reference).toBe(r1.reference)
  })

  it('rejects quantities above stock and price-on-request products', async () => {
    const low = products.find(
      (x) => x.stock > 0 && x.stock < 5 && x.price != null,
    ) as (typeof products)[number]
    await expect(
      demoStorefront.createOrder(base([{ productId: low.id, quantity: low.stock + 1 }])),
    ).rejects.toBeInstanceOf(OrderError)
    const por = products.find((x) => x.priceOnRequest) as (typeof products)[number]
    await expect(
      demoStorefront.createOrder(base([{ productId: por.id, quantity: 1 }])),
    ).rejects.toMatchObject({ code: 'stock' })
  })

  it('deducts stock on confirmation and restores it on cancellation', async () => {
    await demoAdmin.signInDemo()
    const p = products.find(
      (x) => x.stock >= 3 && x.price != null && !x.priceOnRequest,
    ) as (typeof products)[number]
    const r = await demoStorefront.createOrder(base([{ productId: p.id, quantity: 2 }]))
    const before = (await demoAdmin.getProduct(p.id))?.stock as number
    await demoAdmin.updateOrderStatus(r.orderId, 'confirmed', null)
    expect((await demoAdmin.getProduct(p.id))?.stock).toBe(before - 2)
    await demoAdmin.updateOrderStatus(r.orderId, 'preparing', null)
    expect((await demoAdmin.getProduct(p.id))?.stock).toBe(before - 2)
    await demoAdmin.updateOrderStatus(r.orderId, 'cancelled', null)
    expect((await demoAdmin.getProduct(p.id))?.stock).toBe(before)
    await expect(demoAdmin.updateOrderStatus(r.orderId, 'delivered', null)).rejects.toThrow(
      'invalid_transition',
    )
  })

  it('never exposes purchase costs to the storefront', async () => {
    const res = await demoStorefront.listProducts({ pageSize: 5 })
    expect(res.items.every((p) => !('purchaseCost' in p))).toBe(true)
  })
})
