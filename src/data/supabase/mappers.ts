/**
 * Maps PostgreSQL rows (snake_case, `_fr`/`_ar` columns) to domain types and back.
 */
import type {
  AdminProduct,
  Banner,
  Brand,
  Category,
  ContentPage,
  DeliveryZone,
  HomeSection,
  InventoryMovement,
  LocalizedText,
  MediaAsset,
  Order,
  PaymentMethod,
  Product,
  RepairService,
  ServiceRequest,
} from '@/types/domain'

type Row = Record<string, unknown>

const s = (v: unknown): string => (v == null ? '' : String(v))
const sn = (v: unknown): string | null => (v == null || v === '' ? null : String(v))
const num = (v: unknown): number => (v == null ? 0 : Number(v))
const numn = (v: unknown): number | null => (v == null ? null : Number(v))

/** `{prefix}_fr` + `{prefix}_ar` columns → LocalizedText (null when French is empty). */
export function loc(row: Row, prefix: string): LocalizedText | null {
  const fr = sn(row[`${prefix}_fr`])
  return fr == null ? null : { fr, ar: sn(row[`${prefix}_ar`]) }
}
const locReq = (row: Row, prefix: string): LocalizedText => loc(row, prefix) ?? { fr: '', ar: null }

/** LocalizedText → `{prefix}_fr` / `{prefix}_ar` columns. */
export function unloc(prefix: string, v: LocalizedText | null | undefined): Row {
  return { [`${prefix}_fr`]: v?.fr?.trim() || null, [`${prefix}_ar`]: v?.ar?.trim() || null }
}

export const toCategory = (r: Row): Category => ({
  id: s(r.id),
  slug: s(r.slug),
  name: locReq(r, 'name'),
  description: loc(r, 'description'),
  parentId: sn(r.parent_id),
  imageUrl: sn(r.image_url),
  icon: s(r.icon) || 'other',
  sortOrder: num(r.sort_order),
  isVisible: Boolean(r.is_visible),
  isArchived: Boolean(r.is_archived),
  specTemplate: (s(r.spec_template) || 'generic') as Category['specTemplate'],
})

export const fromCategory = (c: Category): Row => ({
  ...(c.id ? { id: c.id } : {}),
  slug: c.slug,
  ...unloc('name', c.name),
  ...unloc('description', c.description),
  parent_id: c.parentId,
  image_url: c.imageUrl,
  icon: c.icon,
  sort_order: c.sortOrder,
  is_visible: c.isVisible,
  is_archived: c.isArchived,
  spec_template: c.specTemplate,
})

export const toBrand = (r: Row): Brand => ({
  id: s(r.id),
  slug: s(r.slug),
  name: s(r.name),
  logoUrl: sn(r.logo_url),
  isVisible: Boolean(r.is_visible),
  sortOrder: num(r.sort_order),
})

export const fromBrand = (b: Brand): Row => ({
  ...(b.id ? { id: b.id } : {}),
  slug: b.slug,
  name: b.name,
  logo_url: b.logoUrl,
  is_visible: b.isVisible,
  sort_order: b.sortOrder,
})

export function toAdminProduct(r: Row): AdminProduct {
  const images = ((r.product_images as Row[] | undefined) ?? [])
    .map((i) => ({ id: s(i.id), url: s(i.url), alt: loc(i, 'alt'), sortOrder: num(i.sort_order) }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const specs = ((r.product_specifications as Row[] | undefined) ?? [])
    .map((x) => ({
      key: s(x.key),
      label: locReq(x, 'label'),
      value: s(x.value),
      sortOrder: num(x.sort_order),
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const cost = r.product_costs as Row | Row[] | null | undefined
  const costRow = Array.isArray(cost) ? cost[0] : cost
  return {
    id: s(r.id),
    slug: s(r.slug),
    sku: s(r.sku),
    brandId: sn(r.brand_id),
    categoryId: s(r.category_id),
    name: locReq(r, 'name'),
    shortDescription: loc(r, 'short_description'),
    description: loc(r, 'description'),
    images,
    price: numn(r.price),
    priceOnRequest: Boolean(r.price_on_request),
    promoPrice: numn(r.promo_price),
    promoStartsAt: sn(r.promo_starts_at),
    promoEndsAt: sn(r.promo_ends_at),
    stock: num(r.stock),
    lowStockThreshold: num(r.low_stock_threshold),
    availabilityMode: (s(r.availability_mode) || 'auto') as Product['availabilityMode'],
    condition: (s(r.condition) || 'new') as Product['condition'],
    warranty: loc(r, 'warranty'),
    specs,
    isFeatured: Boolean(r.is_featured),
    isNewArrival: Boolean(r.is_new_arrival),
    status: s(r.status) as Product['status'],
    salesCount: num(r.sales_count),
    seoTitle: loc(r, 'seo_title'),
    seoDescription: loc(r, 'seo_description'),
    isDemo: Boolean(r.is_demo),
    createdAt: s(r.created_at),
    updatedAt: s(r.updated_at),
    purchaseCost: costRow ? numn(costRow.purchase_cost) : null,
  }
}

export function toProduct(r: Row): Product {
  const { purchaseCost: _ignored, ...p } = toAdminProduct(r)
  return p
}

/** JSON produced by `public.product_json` is already camelCase. */
export function normalizeProductJson(j: Product): Product {
  return {
    ...j,
    price: numn(j.price),
    promoPrice: numn(j.promoPrice),
    stock: num(j.stock),
    lowStockThreshold: num(j.lowStockThreshold),
    salesCount: num(j.salesCount),
    images: j.images ?? [],
    specs: j.specs ?? [],
  }
}

export const toZone = (r: Row): DeliveryZone => ({
  id: s(r.id),
  city: locReq(r, 'city'),
  fee: num(r.fee),
  freeThreshold: numn(r.free_threshold),
  estimatedDelay: loc(r, 'estimated_delay'),
  isActive: Boolean(r.is_active),
  sortOrder: num(r.sort_order),
})

export const fromZone = (z: DeliveryZone): Row => ({
  ...(z.id && !z.id.startsWith('new-') ? { id: z.id } : {}),
  ...unloc('city', z.city),
  fee: z.fee,
  free_threshold: z.freeThreshold,
  ...unloc('estimated_delay', z.estimatedDelay),
  is_active: z.isActive,
  sort_order: z.sortOrder,
})

export const toPaymentMethod = (r: Row): PaymentMethod => ({
  code: s(r.code) as PaymentMethod['code'],
  label: locReq(r, 'label'),
  description: loc(r, 'description'),
  isEnabled: Boolean(r.is_enabled),
  deliveryMethods: (r.delivery_methods as PaymentMethod['deliveryMethods']) ?? [],
  sortOrder: num(r.sort_order),
})

export const fromPaymentMethod = (m: PaymentMethod): Row => ({
  code: m.code,
  ...unloc('label', m.label),
  ...unloc('description', m.description),
  is_enabled: m.isEnabled,
  delivery_methods: m.deliveryMethods,
  sort_order: m.sortOrder,
})

export const toService = (r: Row): RepairService => ({
  id: s(r.id),
  slug: s(r.slug),
  kind: s(r.kind) as RepairService['kind'],
  name: locReq(r, 'name'),
  description: loc(r, 'description'),
  icon: s(r.icon) || 'wrench',
  imageUrl: sn(r.image_url),
  priceFrom: numn(r.price_from),
  isVisible: Boolean(r.is_visible),
  sortOrder: num(r.sort_order),
})

export const fromService = (v: RepairService): Row => ({
  ...(v.id ? { id: v.id } : {}),
  slug: v.slug,
  kind: v.kind,
  ...unloc('name', v.name),
  ...unloc('description', v.description),
  icon: v.icon,
  image_url: v.imageUrl,
  price_from: v.priceFrom,
  is_visible: v.isVisible,
  sort_order: v.sortOrder,
})

export const toServiceRequest = (r: Row): ServiceRequest => ({
  id: s(r.id),
  reference: s(r.reference),
  trackingToken: s(r.tracking_token),
  kind: s(r.kind) as ServiceRequest['kind'],
  serviceId: sn(r.service_id),
  customerName: s(r.customer_name),
  customerPhone: s(r.customer_phone),
  deviceType: s(r.device_type),
  brandModel: sn(r.brand_model),
  description: s(r.description),
  channel: s(r.channel) as ServiceRequest['channel'],
  status: s(r.status) as ServiceRequest['status'],
  internalNotes: sn(r.internal_notes),
  locale: s(r.locale) === 'ar' ? 'ar' : 'fr',
  createdAt: s(r.created_at),
  updatedAt: s(r.updated_at),
})

export const toBanner = (r: Row): Banner => ({
  id: s(r.id),
  title: locReq(r, 'title'),
  subtitle: loc(r, 'subtitle'),
  ctaLabel: loc(r, 'cta_label'),
  ctaHref: sn(r.cta_href),
  imageUrl: sn(r.image_url),
  tone: (s(r.tone) || 'blue') as Banner['tone'],
  placement: (s(r.placement) || 'promo') as Banner['placement'],
  isVisible: Boolean(r.is_visible),
  sortOrder: num(r.sort_order),
  startsAt: sn(r.starts_at),
  endsAt: sn(r.ends_at),
})

export const fromBanner = (b: Banner): Row => ({
  ...(b.id ? { id: b.id } : {}),
  ...unloc('title', b.title),
  ...unloc('subtitle', b.subtitle),
  ...unloc('cta_label', b.ctaLabel),
  cta_href: b.ctaHref || null,
  image_url: b.imageUrl,
  tone: b.tone,
  placement: b.placement,
  is_visible: b.isVisible,
  sort_order: b.sortOrder,
  starts_at: b.startsAt,
  ends_at: b.endsAt,
})

export const toHomeSection = (r: Row): HomeSection => ({
  key: s(r.key) as HomeSection['key'],
  title: loc(r, 'title'),
  subtitle: loc(r, 'subtitle'),
  isVisible: Boolean(r.is_visible),
  sortOrder: num(r.sort_order),
  categorySlug: sn(r.category_slug),
})

export const fromHomeSection = (h: HomeSection): Row => ({
  key: h.key,
  ...unloc('title', h.title),
  ...unloc('subtitle', h.subtitle),
  is_visible: h.isVisible,
  sort_order: h.sortOrder,
  category_slug: h.categorySlug,
})

export const toPage = (r: Row): ContentPage => ({
  slug: s(r.slug) as ContentPage['slug'],
  title: locReq(r, 'title'),
  body: locReq(r, 'body'),
  isApproved: Boolean(r.is_approved),
  seoDescription: loc(r, 'seo_description'),
  updatedAt: s(r.updated_at),
})

export const toOrder = (r: Row): Order => ({
  id: s(r.id),
  reference: s(r.reference),
  source: s(r.source) as Order['source'],
  status: s(r.status) as Order['status'],
  customerName: s(r.customer_name),
  customerPhone: s(r.customer_phone),
  city: s(r.city),
  deliveryZoneId: sn(r.delivery_zone_id),
  address: sn(r.address),
  notes: sn(r.notes),
  deliveryMethod: s(r.delivery_method) as Order['deliveryMethod'],
  paymentMethod: s(r.payment_method) as Order['paymentMethod'],
  items: ((r.order_items as Row[] | undefined) ?? []).map((i) => ({
    id: s(i.id),
    productId: sn(i.product_id),
    productName: locReq(i, 'product_name'),
    sku: s(i.sku),
    unitPrice: num(i.unit_price),
    quantity: num(i.quantity),
    lineTotal: num(i.line_total),
    imageUrl: sn(i.image_url),
  })),
  subtotal: num(r.subtotal),
  deliveryFee: num(r.delivery_fee),
  total: num(r.total),
  internalNotes: sn(r.internal_notes),
  stockDeducted: Boolean(r.stock_deducted),
  locale: s(r.locale) === 'ar' ? 'ar' : 'fr',
  history: ((r.order_status_history as Row[] | undefined) ?? [])
    .map((h) => ({
      id: s(h.id),
      fromStatus: sn(h.from_status) as Order['status'] | null,
      toStatus: s(h.to_status) as Order['status'],
      note: sn(h.note),
      changedBy: sn(h.changed_by_email),
      createdAt: s(h.created_at),
    }))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  createdAt: s(r.created_at),
  updatedAt: s(r.updated_at),
})

export const toMovement = (r: Row): InventoryMovement => ({
  id: s(r.id),
  productId: s(r.product_id),
  delta: num(r.delta),
  reason: s(r.reason) as InventoryMovement['reason'],
  orderId: sn(r.order_id),
  note: sn(r.note),
  createdAt: s(r.created_at),
})

export const toMedia = (r: Row): MediaAsset => ({
  id: s(r.id),
  url: s(r.url),
  path: s(r.path),
  folder: s(r.folder),
  fileName: s(r.file_name),
  mimeType: s(r.mime_type),
  sizeBytes: num(r.size_bytes),
  width: numn(r.width),
  height: numn(r.height),
  createdAt: s(r.created_at),
})
