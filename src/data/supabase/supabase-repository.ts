/**
 * Production backend: Supabase (PostgreSQL + Auth + Storage).
 * Security is enforced server-side by RLS and security-definer RPCs; this
 * module only shapes requests and maps rows to domain types.
 */
import type { PostgrestError } from '@supabase/supabase-js'
import { mergeSettings } from '@/config/default-settings'
import { buildSuggestions } from '@/data/catalog-query'
import {
  AuthError,
  OrderError,
  type AdminRepository,
  type AdminSession,
  type StorefrontRepository,
} from '@/data/repository'
import { normalizeSearch } from '@/lib/localized'
import { slugify, uuid } from '@/lib/utils'
import type {
  AdminRole,
  AuditLog,
  CatalogFacets,
  DashboardStats,
  OrderReceipt,
  Paginated,
  Product,
  ProductQuery,
  SiteSettings,
} from '@/types/domain'
import { MEDIA_BUCKET, supabase } from './client'
import * as m from './mappers'

type Row = Record<string, unknown>

function check<T>(res: { data: T; error: PostgrestError | null }): T {
  if (res.error) {
    if (res.error.code === '42501' || /forbidden|permission denied/i.test(res.error.message))
      throw new Error('forbidden')
    throw new Error(res.error.message)
  }
  return res.data
}

const range = (page = 1, pageSize = 20) => [(page - 1) * pageSize, page * pageSize - 1] as const

function paged<T>(items: T[], count: number | null, page = 1, pageSize = 20): Paginated<T> {
  const total = count ?? items.length
  return { items, total, page, pageSize, pageCount: Math.max(1, Math.ceil(total / pageSize)) }
}

/** Escapes a user term for PostgREST `ilike` inside `.or()` filters. */
const likeTerm = (term: string) => `%${term.replace(/[%_\\,()*]/g, ' ').trim()}%`

const PRODUCT_SELECT = '*, product_images(*), product_specifications(*)'
const ADMIN_PRODUCT_SELECT = `${PRODUCT_SELECT}, product_costs(purchase_cost)`
const ORDER_SELECT = '*, order_items(*), order_status_history(*)'

function mapOrderRpcError(err: PostgrestError): OrderError {
  const msg = err.message ?? ''
  if (msg.startsWith('stock:')) return new OrderError('stock', msg, msg.slice(6).split(',').filter(Boolean))
  if (msg.includes('rate_limit')) return new OrderError('rate_limit')
  if (msg.includes('minimum')) return new OrderError('minimum')
  if (msg.includes('invalid')) return new OrderError('invalid')
  if (/fetch|network/i.test(msg)) return new OrderError('network')
  return new OrderError('unknown', msg)
}

/* ───────────── Storefront ───────────── */

let catalogCache: { at: number; categories: Row[]; brands: Row[] } | null = null
async function catalogLists() {
  if (catalogCache && Date.now() - catalogCache.at < 5 * 60_000) return catalogCache
  const [cats, brands] = await Promise.all([
    supabase()
      .from('categories')
      .select('*')
      .eq('is_visible', true)
      .eq('is_archived', false)
      .order('sort_order'),
    supabase().from('brands').select('*').eq('is_visible', true).order('sort_order'),
  ])
  catalogCache = { at: Date.now(), categories: check(cats) ?? [], brands: check(brands) ?? [] }
  return catalogCache
}

export const supabaseStorefront: StorefrontRepository = {
  async getSettings() {
    const data = check(await supabase().from('site_settings').select('data').eq('id', 1).maybeSingle())
    return mergeSettings((data as Row | null)?.data ?? {})
  },
  async listCategories() {
    return (await catalogLists()).categories.map(m.toCategory)
  },
  async listBrands() {
    return (await catalogLists()).brands.map(m.toBrand)
  },
  async listProducts(q: ProductQuery) {
    const res = check(await supabase().rpc('search_products', { params: q })) as Paginated<Product>
    return { ...res, items: res.items.map(m.normalizeProductJson) }
  },
  async getFacets(q): Promise<CatalogFacets> {
    return check(await supabase().rpc('catalog_facets', { params: q })) as CatalogFacets
  },
  async getProductBySlug(slug) {
    const row = check(
      await supabase()
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle(),
    )
    return row ? m.toProduct(row as Row) : null
  },
  async getProductsByIds(ids) {
    if (!ids.length) return []
    const res = await supabaseStorefront.listProducts({ ids, pageSize: 60 })
    return res.items
  },
  async searchSuggestions(term) {
    if (normalizeSearch(term).length < 2) return []
    const [{ categories, brands }, products] = await Promise.all([
      catalogLists(),
      supabaseStorefront.listProducts({ search: term, pageSize: 6, sort: 'relevance' }),
    ])
    return buildSuggestions(products.items, categories.map(m.toCategory), brands.map(m.toBrand), term, true)
  },
  async listBanners() {
    return (
      check(await supabase().from('banners').select('*').eq('is_visible', true).order('sort_order')) ?? []
    ).map(m.toBanner)
  },
  async listHomeSections() {
    return (
      check(
        await supabase().from('homepage_sections').select('*').eq('is_visible', true).order('sort_order'),
      ) ?? []
    ).map(m.toHomeSection)
  },
  async listServices() {
    return (
      check(
        await supabase().from('repair_services').select('*').eq('is_visible', true).order('sort_order'),
      ) ?? []
    ).map(m.toService)
  },
  async getPage(slug) {
    const row = check(await supabase().from('content_pages').select('*').eq('slug', slug).maybeSingle())
    return row ? m.toPage(row as Row) : null
  },
  async listDeliveryZones() {
    return (
      check(await supabase().from('delivery_zones').select('*').eq('is_active', true).order('sort_order')) ??
      []
    ).map(m.toZone)
  },
  async listPaymentMethods() {
    return (
      check(
        await supabase().from('payment_methods').select('*').eq('is_enabled', true).order('sort_order'),
      ) ?? []
    ).map(m.toPaymentMethod)
  },
  async createOrder(input) {
    const { data, error } = await supabase().rpc('create_order', { payload: input })
    if (error) throw mapOrderRpcError(error)
    return data as OrderReceipt
  },
  async createServiceRequest(input) {
    const { data, error } = await supabase().rpc('create_service_request', { payload: input })
    if (error) throw mapOrderRpcError(error)
    return data as { id: string; reference: string }
  },
}

/* ───────────── Admin ───────────── */

async function sessionWithRole(): Promise<AdminSession | null> {
  const { data } = await supabase().auth.getSession()
  const user = data.session?.user
  if (!user) return null
  const { data: role, error } = await supabase().rpc('current_app_role')
  if (error || !role) return null
  return { userId: user.id, email: user.email ?? '', role: role as AdminRole, isDemo: false }
}

async function replaceTable(table: string, key: string, rows: Row[]) {
  const existing = (check(await supabase().from(table).select(key)) ?? []) as unknown as Row[]
  const keep = new Set(rows.map((r) => r[key]).filter(Boolean))
  const toDelete = existing.map((r) => r[key]).filter((k) => !keep.has(k))
  if (toDelete.length)
    check(
      await supabase()
        .from(table)
        .delete()
        .in(key, toDelete as string[]),
    )
  if (rows.length) check(await supabase().from(table).upsert(rows))
}

export const supabaseAdmin: AdminRepository = {
  getSession: sessionWithRole,
  onAuthChange(cb) {
    const { data } = supabase().auth.onAuthStateChange(() => cb())
    return () => data.subscription.unsubscribe()
  },
  async signIn(email, password) {
    const { error } = await supabase().auth.signInWithPassword({ email, password })
    if (error) throw new AuthError('invalid')
    const session = await sessionWithRole()
    if (!session) {
      await supabase().auth.signOut()
      throw new AuthError('not_authorized')
    }
    return session
  },
  async signInDemo() {
    throw new AuthError('not_authorized', 'Demo login is disabled when Supabase is configured.')
  },
  async signOut() {
    await supabase().auth.signOut()
  },
  async requestPasswordReset(email, redirectTo) {
    // Always resolves: never reveal whether an account exists.
    await supabase().auth.resetPasswordForEmail(email, { redirectTo })
  },
  async updatePassword(password) {
    const { error } = await supabase().auth.updateUser({ password })
    if (error) throw new Error(error.message)
  },

  async getDashboardStats() {
    return check(await supabase().rpc('admin_dashboard_stats')) as DashboardStats
  },

  async listProducts(q) {
    let query = supabase().from('products').select(ADMIN_PRODUCT_SELECT, { count: 'exact' })
    query = q.status ? query.eq('status', q.status) : query.neq('status', 'archived')
    if (q.categoryId) query = query.eq('category_id', q.categoryId)
    if (q.stock) query = query.eq('stock_level', q.stock)
    if (q.search?.trim()) query = query.ilike('search_document', likeTerm(normalizeSearch(q.search)))
    const [from, to] = range(q.page, q.pageSize)
    const res = await query.order('updated_at', { ascending: false }).range(from, to)
    return paged(
      (check(res) ?? []).map((r) => m.toAdminProduct(r as Row)),
      res.count,
      q.page,
      q.pageSize,
    )
  },
  async getProduct(id) {
    const row = check(
      await supabase().from('products').select(ADMIN_PRODUCT_SELECT).eq('id', id).maybeSingle(),
    )
    return row ? m.toAdminProduct(row as Row) : null
  },
  async saveProduct(input) {
    const payload = { ...input, slug: slugify(input.slug || input.name.fr) }
    const id = check(await supabase().rpc('admin_save_product', { payload })) as string
    const saved = await supabaseAdmin.getProduct(id)
    if (!saved) throw new Error('not found')
    return saved
  },
  async duplicateProduct(id) {
    const src = await supabaseAdmin.getProduct(id)
    if (!src) throw new Error('not found')
    const suffix = Math.random().toString(36).slice(2, 6)
    const { id: _id, createdAt: _c, updatedAt: _u, salesCount: _s, isDemo: _d, ...rest } = src
    return supabaseAdmin.saveProduct({
      ...rest,
      slug: `${src.slug}-copie-${suffix}`,
      sku: `${src.sku}-C${suffix.toUpperCase()}`,
      name: { fr: `${src.name.fr} (copie)`, ar: src.name.ar ? `${src.name.ar} (نسخة)` : null },
      status: 'draft',
      stock: 0,
    })
  },
  async setProductsStatus(ids, status) {
    check(await supabase().from('products').update({ status }).in('id', ids))
  },
  async adjustStock(productId, delta, note) {
    check(
      await supabase().rpc('admin_adjust_stock', { p_product_id: productId, p_delta: delta, p_note: note }),
    )
  },
  async listInventoryMovements(productId) {
    const rows = check(
      await supabase()
        .from('inventory_movements')
        .select('*')
        .eq('product_id', productId)
        .order('created_at', { ascending: false })
        .limit(50),
    )
    return (rows ?? []).map((r) => m.toMovement(r as Row))
  },

  async listAllCategories() {
    return (check(await supabase().from('categories').select('*').order('sort_order')) ?? []).map((r) =>
      m.toCategory(r as Row),
    )
  },
  async saveCategory(c) {
    const row = check(
      await supabase()
        .from('categories')
        .upsert(m.fromCategory({ ...c, slug: slugify(c.slug || c.name.fr) }))
        .select()
        .single(),
    )
    catalogCache = null
    return m.toCategory(row as Row)
  },
  async deleteCategory(id) {
    check(await supabase().from('categories').delete().eq('id', id))
    catalogCache = null
  },
  async reorderCategories(ids) {
    await Promise.all(
      ids.map((id, i) =>
        supabase()
          .from('categories')
          .update({ sort_order: (i + 1) * 10 })
          .eq('id', id)
          .then(check),
      ),
    )
    catalogCache = null
  },
  async listAllBrands() {
    return (check(await supabase().from('brands').select('*').order('sort_order')) ?? []).map((r) =>
      m.toBrand(r as Row),
    )
  },
  async saveBrand(b) {
    const row = check(
      await supabase()
        .from('brands')
        .upsert(m.fromBrand({ ...b, slug: slugify(b.slug || b.name) }))
        .select()
        .single(),
    )
    catalogCache = null
    return m.toBrand(row as Row)
  },
  async deleteBrand(id) {
    check(await supabase().from('brands').delete().eq('id', id))
    catalogCache = null
  },

  async listOrders(q) {
    let query = supabase().from('orders').select(ORDER_SELECT, { count: 'exact' })
    if (q.status) query = query.eq('status', q.status)
    if (q.source) query = query.eq('source', q.source)
    if (q.search?.trim()) {
      const t = likeTerm(q.search)
      query = query.or(
        `reference.ilike.${t},customer_name.ilike.${t},customer_phone.ilike.${t},city.ilike.${t}`,
      )
    }
    const [from, to] = range(q.page, q.pageSize)
    const res = await query.order('created_at', { ascending: false }).range(from, to)
    return paged(
      (check(res) ?? []).map((r) => m.toOrder(r as Row)),
      res.count,
      q.page,
      q.pageSize,
    )
  },
  async getOrder(id) {
    const row = check(await supabase().from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle())
    return row ? m.toOrder(row as Row) : null
  },
  async updateOrderStatus(id, status, note) {
    check(
      await supabase().rpc('admin_update_order_status', { p_order_id: id, p_status: status, p_note: note }),
    )
  },
  async updateOrderNotes(id, internalNotes) {
    check(await supabase().from('orders').update({ internal_notes: internalNotes }).eq('id', id))
  },
  async exportOrders(q) {
    const res = await supabaseAdmin.listOrders({ ...q, page: 1, pageSize: 5000 })
    return res.items
  },

  async listAllServices() {
    return (check(await supabase().from('repair_services').select('*').order('sort_order')) ?? []).map((r) =>
      m.toService(r as Row),
    )
  },
  async saveService(s) {
    const row = check(
      await supabase()
        .from('repair_services')
        .upsert(m.fromService({ ...s, slug: slugify(s.slug || s.name.fr) }))
        .select()
        .single(),
    )
    return m.toService(row as Row)
  },
  async deleteService(id) {
    check(await supabase().from('repair_services').delete().eq('id', id))
  },
  async listServiceRequests(q) {
    let query = supabase().from('service_requests').select('*', { count: 'exact' })
    if (q.status) query = query.eq('status', q.status)
    if (q.kind) query = query.eq('kind', q.kind)
    if (q.search?.trim()) {
      const t = likeTerm(q.search)
      query = query.or(
        `reference.ilike.${t},customer_name.ilike.${t},customer_phone.ilike.${t},device_type.ilike.${t}`,
      )
    }
    const [from, to] = range(q.page, q.pageSize)
    const res = await query.order('created_at', { ascending: false }).range(from, to)
    return paged(
      (check(res) ?? []).map((r) => m.toServiceRequest(r as Row)),
      res.count,
      q.page,
      q.pageSize,
    )
  },
  async updateServiceRequest(id, patch) {
    const row: Row = {}
    if (patch.status) row.status = patch.status
    if (patch.internalNotes !== undefined) row.internal_notes = patch.internalNotes
    check(await supabase().from('service_requests').update(row).eq('id', id))
  },

  async listAllBanners() {
    return (check(await supabase().from('banners').select('*').order('sort_order')) ?? []).map((r) =>
      m.toBanner(r as Row),
    )
  },
  async saveBanner(b) {
    const row = check(await supabase().from('banners').upsert(m.fromBanner(b)).select().single())
    return m.toBanner(row as Row)
  },
  async deleteBanner(id) {
    check(await supabase().from('banners').delete().eq('id', id))
  },
  async listAllHomeSections() {
    return (check(await supabase().from('homepage_sections').select('*').order('sort_order')) ?? []).map(
      (r) => m.toHomeSection(r as Row),
    )
  },
  async saveHomeSections(sections) {
    check(await supabase().from('homepage_sections').upsert(sections.map(m.fromHomeSection)))
  },
  async listPages() {
    return (check(await supabase().from('content_pages').select('*').order('slug')) ?? []).map((r) =>
      m.toPage(r as Row),
    )
  },
  async savePage(p) {
    check(
      await supabase()
        .from('content_pages')
        .update({
          ...m.unloc('title', p.title),
          body_fr: p.body.fr,
          body_ar: p.body.ar || null,
          is_approved: p.isApproved,
          ...m.unloc('seo_description', p.seoDescription),
        })
        .eq('slug', p.slug),
    )
  },
  async getSettings() {
    return supabaseStorefront.getSettings()
  },
  async saveSettings(s: SiteSettings) {
    check(await supabase().from('site_settings').update({ data: s }).eq('id', 1))
  },
  async listAllDeliveryZones() {
    return (check(await supabase().from('delivery_zones').select('*').order('sort_order')) ?? []).map((r) =>
      m.toZone(r as Row),
    )
  },
  async saveDeliveryZones(zones) {
    await replaceTable(
      'delivery_zones',
      'id',
      zones.map((z) => ({ ...m.fromZone(z), id: z.id && !z.id.startsWith('new-') ? z.id : uuid() })),
    )
  },
  async listAllPaymentMethods() {
    return (check(await supabase().from('payment_methods').select('*').order('sort_order')) ?? []).map((r) =>
      m.toPaymentMethod(r as Row),
    )
  },
  async savePaymentMethods(methods) {
    check(await supabase().from('payment_methods').upsert(methods.map(m.fromPaymentMethod)))
  },

  async listMedia(folder) {
    let q = supabase().from('media_assets').select('*').order('created_at', { ascending: false }).limit(500)
    if (folder) q = q.eq('folder', folder)
    return (check(await q) ?? []).map((r) => m.toMedia(r as Row))
  },
  async uploadMedia(file, folder, fileName, dims) {
    const ext =
      file.type === 'image/webp'
        ? 'webp'
        : file.type === 'image/png'
          ? 'png'
          : file.type === 'image/gif'
            ? 'gif'
            : file.type === 'image/avif'
              ? 'avif'
              : 'jpg'
    const path = `${folder}/${new Date().getFullYear()}/${uuid()}.${ext}`
    const up = await supabase()
      .storage.from(MEDIA_BUCKET)
      .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false })
    if (up.error) throw new Error(up.error.message)
    const url = supabase().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
    const row = check(
      await supabase()
        .from('media_assets')
        .insert({
          path,
          url,
          folder,
          file_name: fileName.slice(0, 200),
          mime_type: file.type,
          size_bytes: file.size,
          width: dims?.width ?? null,
          height: dims?.height ?? null,
        })
        .select()
        .single(),
    )
    return m.toMedia(row as Row)
  },
  async deleteMedia(id) {
    const row = check(await supabase().from('media_assets').select('*').eq('id', id).single()) as Row
    const used = await supabaseAdmin.listUsedMediaUrls()
    if (used.has(String(row.url))) throw new Error('in_use')
    const rm = await supabase()
      .storage.from(MEDIA_BUCKET)
      .remove([String(row.path)])
    if (rm.error) throw new Error(rm.error.message)
    check(await supabase().from('media_assets').delete().eq('id', id))
  },
  async listUsedMediaUrls() {
    const [imgs, cats, brands, banners, services, settings] = await Promise.all([
      supabase().from('product_images').select('url'),
      supabase().from('categories').select('image_url').not('image_url', 'is', null),
      supabase().from('brands').select('logo_url').not('logo_url', 'is', null),
      supabase().from('banners').select('image_url').not('image_url', 'is', null),
      supabase().from('repair_services').select('image_url').not('image_url', 'is', null),
      supabaseStorefront.getSettings(),
    ])
    const urls = new Set<string>()
    ;(check(imgs) ?? []).forEach((r) => urls.add(String((r as Row).url)))
    ;(check(cats) ?? []).forEach((r) => urls.add(String((r as Row).image_url)))
    ;(check(brands) ?? []).forEach((r) => urls.add(String((r as Row).logo_url)))
    ;(check(banners) ?? []).forEach((r) => urls.add(String((r as Row).image_url)))
    ;(check(services) ?? []).forEach((r) => urls.add(String((r as Row).image_url)))
    const { logoUrl, logoLightUrl, logoDarkUrl, appIconUrl, faviconUrl } = settings.general
    ;[logoUrl, logoLightUrl, logoDarkUrl, appIconUrl, faviconUrl, settings.seo.ogImageUrl].forEach(
      (url) => url && urls.add(url),
    )
    return urls
  },

  async listAdminUsers() {
    const rows = (check(await supabase().rpc('admin_list_users')) ?? []) as Row[]
    return rows.map((r) => ({
      id: String(r.id),
      email: String(r.email ?? ''),
      fullName: (r.full_name as string | null) ?? null,
      role: (r.role as AdminRole | null) ?? null,
      createdAt: String(r.created_at),
    }))
  },
  async setUserRole(userId, role) {
    check(await supabase().rpc('admin_set_role', { p_user_id: userId, p_role: role }))
  },
  async listAuditLogs(limit) {
    const rows =
      check(
        await supabase()
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit),
      ) ?? []
    return rows.map((r): AuditLog => ({
      id: String((r as Row).id),
      actorEmail: ((r as Row).actor_email as string | null) ?? null,
      action: `${(r as Row).entity}.${(r as Row).action}`,
      entity: String((r as Row).entity),
      entityId: ((r as Row).entity_id as string | null) ?? null,
      details: ((r as Row).details as Record<string, unknown> | null) ?? null,
      createdAt: String((r as Row).created_at),
    }))
  },
}
