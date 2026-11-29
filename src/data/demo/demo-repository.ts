/**
 * DEMO backend — runs entirely in the browser with fictional data persisted
 * to localStorage. It mimics the server rules (price recomputation, stock
 * checks, idempotency, rate limiting, status transitions) so the UI behaves
 * like production, but NOTHING here is real: no order is transmitted.
 * Only active when `env.dataMode === 'demo'`.
 */
import { mergeSettings } from '@/config/default-settings'
import { buildSuggestions, computeFacets, paginate, queryProducts } from '@/data/catalog-query'
import {
  AuthError,
  OrderError,
  type AdminRepository,
  type AdminSession,
  type StorefrontRepository,
} from '@/data/repository'
import { checkoutInputSchema, serviceRequestInputSchema } from '@/data/schemas'
import { canTransition, stockActionFor } from '@/lib/order-status'
import { normalizeMoroccanPhone } from '@/lib/phone'
import { computeTotals, effectivePrice, isPurchasable, money } from '@/lib/pricing'
import { normalizeSearch } from '@/lib/localized'
import { slugify, uuid } from '@/lib/utils'
import type { AdminProduct, AuditLog, DashboardStats, Order, OrderStatus, Product } from '@/types/domain'
import { createDemoDatabase, DEMO_DB_VERSION, type DemoDatabase } from './seed'

const STORAGE_KEY = 'ew-demo-db'
const SESSION_KEY = 'ew-demo-admin'
const DEMO_EMAIL = 'demo@electrowadia.local'
const LATENCY = 180

const wait = (ms = LATENCY) => new Promise((r) => setTimeout(r, ms))
const clone = <T>(v: T): T => structuredClone(v)
const nowIso = () => new Date().toISOString()

function load(): DemoDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabase
      if (parsed.version === DEMO_DB_VERSION) return { ...parsed, settings: mergeSettings(parsed.settings) }
    }
  } catch {
    /* corrupted → reset */
  }
  return createDemoDatabase()
}

let db = load()
const authListeners = new Set<() => void>()

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
  } catch (e) {
    console.warn('[demo] localStorage is full; changes are kept in memory only.', e)
  }
}

function audit(
  action: string,
  entity: string,
  entityId: string | null,
  details: Record<string, unknown> | null = null,
) {
  const log: AuditLog = {
    id: uuid(),
    actorEmail: DEMO_EMAIL,
    action,
    entity,
    entityId,
    details,
    createdAt: nowIso(),
  }
  db.audit = [log, ...db.audit].slice(0, 200)
}

/** Strip private fields (purchase cost) for public reads. */
function toPublic(p: AdminProduct): Product {
  const { purchaseCost: _cost, ...rest } = p
  return clone(rest)
}

const publishedProducts = () => db.products.filter((p) => p.status === 'published').map(toPublic)
const visibleCategories = () => db.categories.filter((c) => c.isVisible && !c.isArchived)
const visibleBrands = () => db.brands.filter((b) => b.isVisible)

function requireSession(): AdminSession {
  const s = readSession()
  if (!s) throw new AuthError('not_authorized')
  return s
}

function readSession(): AdminSession | null {
  try {
    return sessionStorage.getItem(SESSION_KEY)
      ? { userId: 'demo-admin', email: DEMO_EMAIL, role: 'super_admin', isDemo: true }
      : null
  } catch {
    return null
  }
}

function newReference(prefix: string, seq: number) {
  const d = new Date()
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `${prefix}-${ymd}-D${String(seq).padStart(3, '0')}`
}

function applyStock(order: Order, action: 'deduct' | 'restore') {
  for (const item of order.items) {
    const p = db.products.find((x) => x.id === item.productId)
    if (!p) continue
    const delta = action === 'deduct' ? -item.quantity : item.quantity
    p.stock += delta
    p.salesCount = Math.max(0, p.salesCount + (action === 'deduct' ? item.quantity : -item.quantity))
    db.movements.unshift({
      id: uuid(),
      productId: p.id,
      delta,
      reason: action === 'deduct' ? 'order' : 'order_cancelled',
      orderId: order.id,
      note: order.reference,
      createdAt: nowIso(),
    })
  }
  order.stockDeducted = action === 'deduct'
}

export const demoStorefront: StorefrontRepository = {
  async getSettings() {
    await wait(60)
    return clone(db.settings)
  },
  async listCategories() {
    await wait(60)
    return clone(visibleCategories().sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async listBrands() {
    await wait(60)
    return clone(visibleBrands().sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async listProducts(q) {
    await wait()
    return queryProducts(publishedProducts(), visibleCategories(), visibleBrands(), q)
  },
  async getFacets(q) {
    await wait()
    return computeFacets(publishedProducts(), visibleCategories(), visibleBrands(), q)
  },
  async getProductBySlug(slug) {
    await wait()
    const p = db.products.find((x) => x.slug === slug && x.status === 'published')
    return p ? toPublic(p) : null
  },
  async getProductsByIds(ids) {
    await wait(100)
    const set = new Set(ids)
    return publishedProducts().filter((p) => set.has(p.id))
  },
  async searchSuggestions(term) {
    await wait(90)
    return buildSuggestions(publishedProducts(), visibleCategories(), visibleBrands(), term)
  },
  async listBanners() {
    await wait(60)
    const now = Date.now()
    return clone(
      db.banners
        .filter(
          (b) =>
            b.isVisible &&
            (!b.startsAt || +new Date(b.startsAt) <= now) &&
            (!b.endsAt || +new Date(b.endsAt) >= now),
        )
        .sort((a, b) => a.sortOrder - b.sortOrder),
    )
  },
  async listHomeSections() {
    await wait(60)
    return clone(db.homeSections.filter((s) => s.isVisible).sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async listServices() {
    await wait(80)
    return clone(db.services.filter((s) => s.isVisible).sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async getPage(slug) {
    await wait(80)
    return clone(db.pages.find((p) => p.slug === slug) ?? null)
  },
  async listDeliveryZones() {
    await wait(60)
    return clone(db.zones.filter((z) => z.isActive).sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async listPaymentMethods() {
    await wait(60)
    return clone(db.paymentMethods.filter((m) => m.isEnabled).sort((a, b) => a.sortOrder - b.sortOrder))
  },

  async createOrder(input) {
    await wait(500)
    const parsed = checkoutInputSchema.safeParse(input)
    if (!parsed.success) throw new OrderError('invalid')
    const v = parsed.data

    // Idempotency: a retried submission returns the original order.
    const existingId = db.idempotency[v.idempotencyKey]
    const existing = existingId && db.orders.find((o) => o.id === existingId)
    if (existing) return receiptOf(existing)

    // Rate limit: max 5 orders / 10 minutes per browser in demo.
    const windowStart = Date.now() - 10 * 60_000
    db.rateLimit = db.rateLimit.filter((t) => t > windowStart)
    if (db.rateLimit.length >= 5) throw new OrderError('rate_limit')

    const s = db.settings.commerce
    if (v.deliveryMethod === 'home_delivery' && !s.homeDeliveryEnabled) throw new OrderError('invalid')
    if (v.deliveryMethod === 'store_pickup' && !s.pickupEnabled) throw new OrderError('invalid')
    const pm = db.paymentMethods.find((m) => m.code === v.paymentMethod && m.isEnabled)
    if (!pm || !pm.deliveryMethods.includes(v.deliveryMethod)) throw new OrderError('invalid')

    const zone =
      v.deliveryMethod === 'home_delivery'
        ? (db.zones.find((z) => z.id === v.deliveryZoneId && z.isActive) ?? null)
        : null
    if (v.deliveryMethod === 'home_delivery' && !zone) throw new OrderError('invalid')

    // Merge duplicate lines, then re-price from the "server" catalog.
    const qty = new Map<string, number>()
    v.items.forEach((i) => qty.set(i.productId, (qty.get(i.productId) ?? 0) + i.quantity))
    const bad: string[] = []
    const lines = [...qty.entries()].map(([productId, quantity]) => {
      const p = db.products.find((x) => x.id === productId)
      if (!p || !isPurchasable(p) || quantity > p.stock || quantity > s.maxQuantityPerItem) {
        bad.push(productId)
        return null
      }
      const unitPrice = effectivePrice(p) as number
      return { p, quantity, unitPrice }
    })
    if (bad.length) throw new OrderError('stock', undefined, bad)
    const valid = lines.filter((l): l is NonNullable<typeof l> => l !== null)

    const totals = computeTotals(valid, {
      method: v.deliveryMethod,
      zone,
      globalFreeThreshold: s.freeDeliveryThreshold,
    })
    if (totals.subtotal < s.minimumOrderAmount) throw new OrderError('minimum')

    const id = uuid()
    const created = nowIso()
    const order: Order = {
      id,
      reference: newReference('EW', db.orderSeq++),
      source: v.source,
      status: 'pending',
      customerName: v.customerName,
      customerPhone: normalizeMoroccanPhone(v.customerPhone) as string,
      city: zone ? zone.city.fr : db.settings.general.city,
      deliveryZoneId: zone?.id ?? null,
      address: v.deliveryMethod === 'home_delivery' ? v.address : null,
      notes: v.notes,
      deliveryMethod: v.deliveryMethod,
      paymentMethod: v.paymentMethod,
      items: valid.map((l) => ({
        id: uuid(),
        productId: l.p.id,
        productName: clone(l.p.name),
        sku: l.p.sku,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        lineTotal: money(l.unitPrice * l.quantity),
        imageUrl: l.p.images[0]?.url ?? null,
      })),
      ...totals,
      internalNotes: null,
      stockDeducted: false,
      locale: v.locale,
      history: [
        {
          id: uuid(),
          fromStatus: null,
          toStatus: 'pending',
          note: null,
          changedBy: null,
          createdAt: created,
        },
      ],
      createdAt: created,
      updatedAt: created,
    }
    db.orders.unshift(order)
    db.idempotency[v.idempotencyKey] = id
    db.rateLimit.push(Date.now())
    persist()
    return receiptOf(order)
  },

  async createServiceRequest(input) {
    await wait(400)
    const parsed = serviceRequestInputSchema.safeParse(input)
    if (!parsed.success) throw new OrderError('invalid')
    const v = parsed.data
    const existingId = db.idempotency[v.idempotencyKey]
    const existing = existingId && db.serviceRequests.find((r) => r.id === existingId)
    if (existing) return { id: existing.id, reference: existing.reference }
    const id = uuid()
    const reference = newReference('SR', db.requestSeq++)
    db.serviceRequests.unshift({
      id,
      reference,
      trackingToken: `${uuid()}${uuid()}`.replace(/-/g, ''),
      kind: v.kind,
      serviceId: v.serviceId,
      customerName: v.customerName,
      customerPhone: normalizeMoroccanPhone(v.customerPhone) as string,
      deviceType: v.deviceType,
      brandModel: v.brandModel,
      description: v.description,
      channel: v.channel,
      status: 'new',
      internalNotes: null,
      locale: v.locale,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    })
    db.idempotency[v.idempotencyKey] = id
    persist()
    return { id, reference }
  },
}

function receiptOf(o: Order) {
  return {
    orderId: o.id,
    reference: o.reference,
    source: o.source,
    items: o.items.map((i) => ({
      name: i.productName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    deliveryFee: o.deliveryFee,
    total: o.total,
    customerName: o.customerName,
    city: o.city,
    deliveryMethod: o.deliveryMethod,
    paymentMethod: o.paymentMethod,
    createdAt: o.createdAt,
  }
}

const matches = (term: string | undefined, ...fields: (string | null | undefined)[]) =>
  !term?.trim() || fields.some((f) => f && normalizeSearch(f).includes(normalizeSearch(term)))

/** Collects every media URL referenced by content, so in-use images can't be deleted. */
function usedUrls(): Set<string> {
  const urls = new Set<string>()
  db.products.forEach((p) => p.images.forEach((i) => urls.add(i.url)))
  db.categories.forEach((c) => c.imageUrl && urls.add(c.imageUrl))
  db.brands.forEach((b) => b.logoUrl && urls.add(b.logoUrl))
  db.banners.forEach((b) => b.imageUrl && urls.add(b.imageUrl))
  db.services.forEach((s) => s.imageUrl && urls.add(s.imageUrl))
  const g = db.settings.general
  ;[g.logoUrl, g.logoLightUrl, g.logoDarkUrl, g.appIconUrl, g.faviconUrl, db.settings.seo.ogImageUrl].forEach(
    (url) => url && urls.add(url),
  )
  return urls
}

export const demoAdmin: AdminRepository = {
  async getSession() {
    return readSession()
  },
  onAuthChange(cb) {
    authListeners.add(cb)
    return () => authListeners.delete(cb)
  },
  async signIn() {
    await wait()
    // Demo mode never accepts credentials: use the explicit demo entry instead.
    throw new AuthError('invalid')
  },
  async signInDemo() {
    sessionStorage.setItem(SESSION_KEY, '1')
    authListeners.forEach((l) => l())
    return readSession() as AdminSession
  },
  async signOut() {
    sessionStorage.removeItem(SESSION_KEY)
    authListeners.forEach((l) => l())
  },
  async requestPasswordReset() {
    await wait()
  },
  async updatePassword() {
    await wait()
  },

  async getDashboardStats(): Promise<DashboardStats> {
    requireSession()
    await wait()
    const products = db.products.filter((p) => p.status !== 'archived')
    const dayAgo = Date.now() - 86_400_000
    const delivered = db.orders.filter((o) => o.status === 'delivered')
    const byDay = new Map<string, { revenue: number; orders: number }>()
    for (let i = 29; i >= 0; i--)
      byDay.set(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10), { revenue: 0, orders: 0 })
    delivered.forEach((o) => {
      const k = o.createdAt.slice(0, 10)
      const e = byDay.get(k)
      if (e) {
        e.revenue += o.total
        e.orders += 1
      }
    })
    const statuses: OrderStatus[] = [
      'pending',
      'confirmed',
      'preparing',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'returned',
    ]
    return {
      totalProducts: products.length,
      inStock: products.filter((p) => p.stock > p.lowStockThreshold).length,
      outOfStock: products.filter((p) => p.stock <= 0).length,
      lowStock: products.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold).length,
      newOrders: db.orders.filter((o) => +new Date(o.createdAt) > dayAgo).length,
      pendingOrders: db.orders.filter((o) => o.status === 'pending').length,
      completedOrders: delivered.length,
      cancelledOrders: db.orders.filter((o) => o.status === 'cancelled').length,
      revenue: money(delivered.reduce((s, o) => s + o.total, 0)),
      openServiceRequests: db.serviceRequests.filter((r) => !['completed', 'cancelled'].includes(r.status))
        .length,
      salesByDay: [...byDay.entries()].map(([date, v]) => ({ date, ...v })),
      ordersByStatus: statuses.map((status) => ({
        status,
        count: db.orders.filter((o) => o.status === status).length,
      })),
      recentActivity: clone(db.audit.slice(0, 8)),
    }
  },

  async listProducts(q) {
    requireSession()
    await wait()
    const list = db.products
      .filter((p) => (q.status ? p.status === q.status : p.status !== 'archived'))
      .filter((p) => !q.categoryId || p.categoryId === q.categoryId)
      .filter((p) =>
        q.stock === 'out'
          ? p.stock <= 0
          : q.stock === 'low'
            ? p.stock > 0 && p.stock <= p.lowStockThreshold
            : true,
      )
      .filter((p) => matches(q.search, p.name.fr, p.name.ar, p.sku))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return paginate(clone(list), q.page, q.pageSize ?? 20)
  },
  async getProduct(id) {
    requireSession()
    await wait(100)
    return clone(db.products.find((p) => p.id === id) ?? null)
  },
  async saveProduct(input) {
    requireSession()
    await wait()
    const slug = slugify(input.slug || input.name.fr)
    if (db.products.some((p) => p.slug === slug && p.id !== input.id))
      throw new Error('Slug déjà utilisé / المعرّف مستعمل')
    if (db.products.some((p) => p.sku === input.sku && p.id !== input.id))
      throw new Error('Référence déjà utilisée / المرجع مستعمل')
    const existing = input.id ? db.products.find((p) => p.id === input.id) : undefined
    const saved: AdminProduct = {
      ...input,
      id: existing?.id ?? uuid(),
      slug,
      salesCount: existing?.salesCount ?? 0,
      isDemo: existing?.isDemo ?? false,
      createdAt: existing?.createdAt ?? nowIso(),
      updatedAt: nowIso(),
    }
    if (existing && existing.stock !== saved.stock) {
      db.movements.unshift({
        id: uuid(),
        productId: saved.id,
        delta: saved.stock - existing.stock,
        reason: 'manual',
        orderId: null,
        note: null,
        createdAt: nowIso(),
      })
    }
    db.products = existing ? db.products.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...db.products]
    audit(existing ? 'product.update' : 'product.create', 'products', saved.id, { name: saved.name.fr })
    persist()
    return clone(saved)
  },
  async duplicateProduct(id) {
    requireSession()
    const src = db.products.find((p) => p.id === id)
    if (!src) throw new Error('not found')
    const suffix = Math.random().toString(36).slice(2, 6)
    const copy: AdminProduct = {
      ...clone(src),
      id: uuid(),
      slug: `${src.slug}-copie-${suffix}`,
      sku: `${src.sku}-C${suffix.toUpperCase()}`,
      name: { fr: `${src.name.fr} (copie)`, ar: src.name.ar ? `${src.name.ar} (نسخة)` : null },
      status: 'draft',
      salesCount: 0,
      stock: 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    }
    db.products.unshift(copy)
    audit('product.duplicate', 'products', copy.id, { from: id })
    persist()
    return clone(copy)
  },
  async setProductsStatus(ids, status) {
    requireSession()
    await wait()
    const set = new Set(ids)
    db.products.forEach((p) => {
      if (set.has(p.id)) {
        p.status = status
        p.updatedAt = nowIso()
      }
    })
    audit('product.status', 'products', null, { ids, status })
    persist()
  },
  async adjustStock(productId, delta, note) {
    requireSession()
    await wait()
    const p = db.products.find((x) => x.id === productId)
    if (!p) throw new Error('not found')
    if (p.stock + delta < 0) throw new Error('Stock négatif impossible / لا يمكن أن يكون المخزون سالباً')
    p.stock += delta
    p.updatedAt = nowIso()
    db.movements.unshift({
      id: uuid(),
      productId,
      delta,
      reason: 'manual',
      orderId: null,
      note,
      createdAt: nowIso(),
    })
    audit('stock.adjust', 'products', productId, { delta, note })
    persist()
  },
  async listInventoryMovements(productId) {
    requireSession()
    await wait(100)
    return clone(db.movements.filter((m) => m.productId === productId).slice(0, 50))
  },

  async listAllCategories() {
    requireSession()
    await wait(100)
    return clone([...db.categories].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveCategory(c) {
    requireSession()
    await wait()
    const slug = slugify(c.slug || c.name.fr)
    if (db.categories.some((x) => x.slug === slug && x.id !== c.id))
      throw new Error('Slug déjà utilisé / المعرّف مستعمل')
    if (c.parentId === c.id) throw new Error('invalid parent')
    const exists = db.categories.some((x) => x.id === c.id)
    const saved = { ...c, slug, id: c.id || uuid() }
    db.categories = exists
      ? db.categories.map((x) => (x.id === saved.id ? saved : x))
      : [...db.categories, saved]
    audit(exists ? 'category.update' : 'category.create', 'categories', saved.id, { name: saved.name.fr })
    persist()
    return clone(saved)
  },
  async deleteCategory(id) {
    requireSession()
    await wait()
    if (db.products.some((p) => p.categoryId === id) || db.categories.some((c) => c.parentId === id))
      throw new Error('Catégorie utilisée : archivez-la plutôt. / الصنف مستعمل: قم بأرشفته.')
    db.categories = db.categories.filter((c) => c.id !== id)
    audit('category.delete', 'categories', id)
    persist()
  },
  async reorderCategories(ids) {
    requireSession()
    ids.forEach((id, i) => {
      const c = db.categories.find((x) => x.id === id)
      if (c) c.sortOrder = (i + 1) * 10
    })
    persist()
  },
  async listAllBrands() {
    requireSession()
    await wait(100)
    return clone([...db.brands].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveBrand(b) {
    requireSession()
    await wait()
    const slug = slugify(b.slug || b.name)
    if (db.brands.some((x) => x.slug === slug && x.id !== b.id))
      throw new Error('Slug déjà utilisé / المعرّف مستعمل')
    const exists = db.brands.some((x) => x.id === b.id)
    const saved = { ...b, slug, id: b.id || uuid() }
    db.brands = exists ? db.brands.map((x) => (x.id === saved.id ? saved : x)) : [...db.brands, saved]
    audit(exists ? 'brand.update' : 'brand.create', 'brands', saved.id, { name: saved.name })
    persist()
    return clone(saved)
  },
  async deleteBrand(id) {
    requireSession()
    await wait()
    if (db.products.some((p) => p.brandId === id))
      throw new Error('Marque utilisée par des produits. / العلامة مستعملة في منتجات.')
    db.brands = db.brands.filter((b) => b.id !== id)
    audit('brand.delete', 'brands', id)
    persist()
  },

  async listOrders(q) {
    requireSession()
    await wait()
    const list = db.orders
      .filter((o) => !q.status || o.status === q.status)
      .filter((o) => !q.source || o.source === q.source)
      .filter((o) => matches(q.search, o.reference, o.customerName, o.customerPhone, o.city))
    return paginate(clone(list), q.page, q.pageSize ?? 20)
  },
  async getOrder(id) {
    requireSession()
    await wait(100)
    return clone(db.orders.find((o) => o.id === id) ?? null)
  },
  async updateOrderStatus(id, status, note) {
    requireSession()
    await wait()
    const o = db.orders.find((x) => x.id === id)
    if (!o) throw new Error('not found')
    if (!canTransition(o.status, status)) throw new Error('invalid_transition')
    const action = stockActionFor(status, o.stockDeducted)
    if (action === 'deduct') {
      const short = o.items.filter((i) => {
        const p = db.products.find((x) => x.id === i.productId)
        return !p || p.stock < i.quantity
      })
      if (short.length) throw new Error('insufficient_stock')
    }
    if (action) applyStock(o, action)
    o.history.push({
      id: uuid(),
      fromStatus: o.status,
      toStatus: status,
      note,
      changedBy: DEMO_EMAIL,
      createdAt: nowIso(),
    })
    o.status = status
    o.updatedAt = nowIso()
    audit('order.status', 'orders', id, { reference: o.reference, status })
    persist()
  },
  async updateOrderNotes(id, internalNotes) {
    requireSession()
    await wait()
    const o = db.orders.find((x) => x.id === id)
    if (!o) throw new Error('not found')
    o.internalNotes = internalNotes
    o.updatedAt = nowIso()
    persist()
  },
  async exportOrders(q) {
    const all = await demoAdmin.listOrders({ ...q, page: 1, pageSize: 10_000 })
    return all.items
  },

  async listAllServices() {
    requireSession()
    await wait(100)
    return clone([...db.services].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveService(s) {
    requireSession()
    await wait()
    const slug = slugify(s.slug || s.name.fr)
    const exists = db.services.some((x) => x.id === s.id)
    const saved = { ...s, slug, id: s.id || uuid() }
    db.services = exists ? db.services.map((x) => (x.id === saved.id ? saved : x)) : [...db.services, saved]
    audit(exists ? 'service.update' : 'service.create', 'repair_services', saved.id)
    persist()
    return clone(saved)
  },
  async deleteService(id) {
    requireSession()
    await wait()
    db.services = db.services.filter((s) => s.id !== id)
    audit('service.delete', 'repair_services', id)
    persist()
  },
  async listServiceRequests(q) {
    requireSession()
    await wait()
    const list = db.serviceRequests
      .filter((r) => !q.status || r.status === q.status)
      .filter((r) => !q.kind || r.kind === q.kind)
      .filter((r) => matches(q.search, r.reference, r.customerName, r.customerPhone, r.deviceType))
    return paginate(clone(list), q.page, q.pageSize ?? 20)
  },
  async updateServiceRequest(id, patch) {
    requireSession()
    await wait()
    const r = db.serviceRequests.find((x) => x.id === id)
    if (!r) throw new Error('not found')
    Object.assign(r, patch, { updatedAt: nowIso() })
    audit('service_request.update', 'service_requests', id, patch)
    persist()
  },

  async listAllBanners() {
    requireSession()
    await wait(100)
    return clone([...db.banners].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveBanner(b) {
    requireSession()
    await wait()
    const exists = db.banners.some((x) => x.id === b.id)
    const saved = { ...b, id: b.id || uuid() }
    db.banners = exists ? db.banners.map((x) => (x.id === saved.id ? saved : x)) : [...db.banners, saved]
    audit('banner.save', 'banners', saved.id)
    persist()
    return clone(saved)
  },
  async deleteBanner(id) {
    requireSession()
    db.banners = db.banners.filter((b) => b.id !== id)
    audit('banner.delete', 'banners', id)
    persist()
  },
  async listAllHomeSections() {
    requireSession()
    await wait(100)
    return clone([...db.homeSections].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveHomeSections(sections) {
    requireSession()
    await wait()
    db.homeSections = clone(sections)
    audit('homepage.update', 'homepage_sections', null)
    persist()
  },
  async listPages() {
    requireSession()
    await wait(100)
    return clone(db.pages)
  },
  async savePage(p) {
    requireSession()
    await wait()
    db.pages = db.pages.map((x) => (x.slug === p.slug ? { ...p, updatedAt: nowIso() } : x))
    audit('page.update', 'content_pages', p.slug)
    persist()
  },
  async getSettings() {
    requireSession()
    return clone(db.settings)
  },
  async saveSettings(s) {
    requireSession()
    await wait()
    db.settings = clone(s)
    audit('settings.update', 'site_settings', null)
    persist()
  },
  async listAllDeliveryZones() {
    requireSession()
    await wait(100)
    return clone([...db.zones].sort((a, b) => a.sortOrder - b.sortOrder))
  },
  async saveDeliveryZones(zones) {
    requireSession()
    await wait()
    db.zones = clone(zones).map((z) => ({ ...z, id: z.id || uuid() }))
    audit('delivery_zones.update', 'delivery_zones', null)
    persist()
  },
  async listAllPaymentMethods() {
    requireSession()
    await wait(100)
    return clone(db.paymentMethods)
  },
  async savePaymentMethods(methods) {
    requireSession()
    await wait()
    db.paymentMethods = clone(methods)
    audit('payment_methods.update', 'payment_methods', null)
    persist()
  },

  async listMedia(folder) {
    requireSession()
    await wait(100)
    return clone(db.media.filter((m) => !folder || m.folder === folder))
  },
  async uploadMedia(file, folder, fileName, dims) {
    requireSession()
    const url = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    const asset = {
      id: uuid(),
      url,
      path: `${folder}/${fileName}`,
      folder,
      fileName,
      mimeType: file.type,
      sizeBytes: file.size,
      width: dims?.width ?? null,
      height: dims?.height ?? null,
      createdAt: nowIso(),
    }
    db.media.unshift(asset)
    audit('media.upload', 'media_assets', asset.id, { fileName })
    persist()
    return clone(asset)
  },
  async deleteMedia(id) {
    requireSession()
    const m = db.media.find((x) => x.id === id)
    if (m && usedUrls().has(m.url)) throw new Error('in_use')
    db.media = db.media.filter((x) => x.id !== id)
    audit('media.delete', 'media_assets', id)
    persist()
  },
  async listUsedMediaUrls() {
    return usedUrls()
  },

  async listAdminUsers() {
    requireSession()
    await wait(100)
    return [
      {
        id: 'demo-admin',
        email: DEMO_EMAIL,
        fullName: 'Administrateur démo',
        role: 'super_admin',
        createdAt: nowIso(),
      },
    ]
  },
  async setUserRole() {
    requireSession()
    await wait()
  },
  async listAuditLogs(limit) {
    requireSession()
    await wait(100)
    return clone(db.audit.slice(0, limit))
  },
}

/** Resets the demo database to its initial fictional state. */
export function resetDemoDatabase() {
  db = createDemoDatabase()
  persist()
}
