/**
 * Core domain model for ELECTRO WADIA.
 * Shared by the storefront, the admin dashboard and both data backends
 * (demo + Supabase). Database rows are mapped to these types in
 * `src/data/supabase/mappers.ts`.
 */

export type Locale = 'fr' | 'ar'

/** Bilingual text. French is mandatory and is the fallback for Arabic. */
export interface LocalizedText {
  fr: string
  ar?: string | null
}

export type ID = string

/* ───────────── Catalog ───────────── */

export type SpecTemplateKey = 'computer' | 'charger' | 'component' | 'screen' | 'camera' | 'generic'

export interface Category {
  id: ID
  slug: string
  name: LocalizedText
  description: LocalizedText | null
  parentId: ID | null
  imageUrl: string | null
  /** Key of an icon in `src/components/brand/category-icon.tsx`. */
  icon: string
  sortOrder: number
  isVisible: boolean
  isArchived: boolean
  specTemplate: SpecTemplateKey
}

export interface Brand {
  id: ID
  slug: string
  name: string
  logoUrl: string | null
  isVisible: boolean
  sortOrder: number
}

export type ProductCondition = 'new' | 'used' | 'refurbished'
export type ProductStatus = 'draft' | 'published' | 'archived'
/** `auto` derives availability from stock. */
export type AvailabilityMode = 'auto' | 'on_order' | 'unavailable'
export type StockState = 'in_stock' | 'low_stock' | 'out_of_stock' | 'on_order' | 'unavailable'

export interface ProductImage {
  id: ID
  url: string
  alt: LocalizedText | null
  sortOrder: number
}

export interface ProductSpec {
  /** Stable key (e.g. `cpu`, `ram_size`) or `custom:<slug>` for free specs. */
  key: string
  label: LocalizedText
  value: string
  sortOrder: number
}

export interface Product {
  id: ID
  slug: string
  sku: string
  brandId: ID | null
  categoryId: ID
  name: LocalizedText
  shortDescription: LocalizedText | null
  description: LocalizedText | null
  images: ProductImage[]
  /** Regular selling price in MAD. `null` together with `priceOnRequest`. */
  price: number | null
  priceOnRequest: boolean
  promoPrice: number | null
  promoStartsAt: string | null
  promoEndsAt: string | null
  stock: number
  lowStockThreshold: number
  availabilityMode: AvailabilityMode
  condition: ProductCondition
  warranty: LocalizedText | null
  specs: ProductSpec[]
  isFeatured: boolean
  isNewArrival: boolean
  status: ProductStatus
  /** Units sold in confirmed/delivered orders (computed server-side). */
  salesCount: number
  seoTitle: LocalizedText | null
  seoDescription: LocalizedText | null
  /** True for fictional development data. Never shown as real inventory. */
  isDemo: boolean
  createdAt: string
  updatedAt: string
}

/** Admin-only product view, includes private purchase cost. */
export interface AdminProduct extends Product {
  purchaseCost: number | null
}

export type ProductSort = 'relevance' | 'newest' | 'price_asc' | 'price_desc' | 'popular' | 'name'

export interface ProductQuery {
  search?: string
  categorySlug?: string
  brandSlugs?: string[]
  minPrice?: number
  maxPrice?: number
  conditions?: ProductCondition[]
  inStockOnly?: boolean
  promoOnly?: boolean
  newOnly?: boolean
  featuredOnly?: boolean
  /** Spec filters: key → accepted values. */
  specs?: Record<string, string[]>
  ids?: ID[]
  sort?: ProductSort
  page?: number
  pageSize?: number
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

export interface SpecFacet {
  key: string
  label: LocalizedText
  values: { value: string; count: number }[]
}

export interface CatalogFacets {
  brands: { brand: Brand; count: number }[]
  priceRange: { min: number; max: number }
  specs: SpecFacet[]
}

export type SearchSuggestion =
  | {
      kind: 'product'
      id: ID
      slug: string
      label: LocalizedText
      sku: string
      imageUrl: string | null
      price: number | null
      stockState: StockState
      stock: number
    }
  | { kind: 'category'; id: ID; slug: string; label: LocalizedText }
  | { kind: 'brand'; id: ID; slug: string; label: string }

/* ───────────── Commerce ───────────── */

export type DeliveryMethod = 'home_delivery' | 'store_pickup'
export type PaymentMethodCode = 'cash_on_delivery' | 'pay_in_store'

export interface DeliveryZone {
  id: ID
  city: LocalizedText
  fee: number
  /** Zone-specific free delivery threshold; falls back to global setting. */
  freeThreshold: number | null
  estimatedDelay: LocalizedText | null
  isActive: boolean
  sortOrder: number
}

export interface PaymentMethod {
  code: PaymentMethodCode
  label: LocalizedText
  description: LocalizedText | null
  isEnabled: boolean
  /** Which delivery methods this payment method is compatible with. */
  deliveryMethods: DeliveryMethod[]
  sortOrder: number
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned'

export const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'preparing',
  'shipped',
  'out_for_delivery',
  'delivered',
  'cancelled',
  'returned',
]

export type OrderSource = 'website' | 'whatsapp'

export interface OrderItem {
  id: ID
  productId: ID | null
  /** Snapshots: historical orders stay correct when products change. */
  productName: LocalizedText
  sku: string
  unitPrice: number
  quantity: number
  lineTotal: number
  imageUrl: string | null
}

export interface OrderStatusChange {
  id: ID
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  note: string | null
  changedBy: string | null
  createdAt: string
}

export interface Order {
  id: ID
  reference: string
  source: OrderSource
  status: OrderStatus
  customerName: string
  customerPhone: string
  city: string
  deliveryZoneId: ID | null
  address: string | null
  notes: string | null
  deliveryMethod: DeliveryMethod
  paymentMethod: PaymentMethodCode
  items: OrderItem[]
  subtotal: number
  deliveryFee: number
  total: number
  internalNotes: string | null
  stockDeducted: boolean
  locale: Locale
  history: OrderStatusChange[]
  createdAt: string
  updatedAt: string
}

export interface CheckoutInput {
  /** Client-generated UUID; the backend ignores duplicate submissions. */
  idempotencyKey: string
  source: OrderSource
  customerName: string
  customerPhone: string
  deliveryMethod: DeliveryMethod
  deliveryZoneId: ID | null
  address: string | null
  notes: string | null
  paymentMethod: PaymentMethodCode
  locale: Locale
  /** Only product ids + quantities are sent: prices are recomputed server-side. */
  items: { productId: ID; quantity: number }[]
  /** Honeypot field — must stay empty. */
  website?: string
}

export interface OrderReceipt {
  orderId: ID
  reference: string
  source: OrderSource
  items: { name: LocalizedText; quantity: number; unitPrice: number; lineTotal: number }[]
  subtotal: number
  deliveryFee: number
  total: number
  customerName: string
  city: string
  deliveryMethod: DeliveryMethod
  paymentMethod: PaymentMethodCode
  createdAt: string
}

/* ───────────── Services ───────────── */

export type ServiceKind = 'repair' | 'installation' | 'electrical'

export interface RepairService {
  id: ID
  slug: string
  kind: ServiceKind
  name: LocalizedText
  description: LocalizedText | null
  icon: string
  imageUrl: string | null
  /** Optional "à partir de" price in MAD. */
  priceFrom: number | null
  isVisible: boolean
  sortOrder: number
}

export type ServiceRequestStatus = 'new' | 'in_review' | 'quoted' | 'in_progress' | 'completed' | 'cancelled'

export const SERVICE_REQUEST_STATUSES: ServiceRequestStatus[] = [
  'new',
  'in_review',
  'quoted',
  'in_progress',
  'completed',
  'cancelled',
]

export interface ServiceRequestInput {
  idempotencyKey: string
  kind: ServiceKind
  serviceId: ID | null
  customerName: string
  customerPhone: string
  deviceType: string
  brandModel: string | null
  description: string
  channel: OrderSource
  locale: Locale
  website?: string
}

export interface ServiceRequest {
  id: ID
  reference: string
  /** Long random token reserved for future public repair tracking. */
  trackingToken: string
  kind: ServiceKind
  serviceId: ID | null
  customerName: string
  customerPhone: string
  deviceType: string
  brandModel: string | null
  description: string
  channel: OrderSource
  status: ServiceRequestStatus
  internalNotes: string | null
  locale: Locale
  createdAt: string
  updatedAt: string
}

/* ───────────── Content & settings ───────────── */

export interface Banner {
  id: ID
  title: LocalizedText
  subtitle: LocalizedText | null
  ctaLabel: LocalizedText | null
  ctaHref: string | null
  imageUrl: string | null
  /** Visual theme used when no image is provided. */
  tone: 'blue' | 'navy' | 'orange' | 'purple' | 'green'
  placement: 'hero' | 'promo'
  isVisible: boolean
  sortOrder: number
  startsAt: string | null
  endsAt: string | null
}

export type HomeSectionKey =
  | 'categories'
  | 'featured'
  | 'promotions'
  | 'best_sellers'
  | 'new_arrivals'
  | 'gaming'
  | 'laptops'
  | 'accessories'
  | 'repair'
  | 'surveillance'
  | 'advantages'
  | 'contact'

export interface HomeSection {
  key: HomeSectionKey
  title: LocalizedText | null
  subtitle: LocalizedText | null
  isVisible: boolean
  sortOrder: number
  /** Category slug for category-driven rails (gaming, laptops, accessories). */
  categorySlug: string | null
}

export type ContentPageSlug = 'about' | 'faq' | 'delivery' | 'privacy' | 'terms' | 'returns' | 'contact'

export interface ContentPage {
  slug: ContentPageSlug
  title: LocalizedText
  /** Lightweight markdown subset (##, ###, -, paragraphs). Never raw HTML. */
  body: LocalizedText
  /** Legal/commercial pages stay drafts until the owner approves them. */
  isApproved: boolean
  seoDescription: LocalizedText | null
  updatedAt: string
}

export interface PhoneContact {
  id: ID
  label: LocalizedText
  /** E.164 format, e.g. +212620022213 */
  number: string
  hasWhatsApp: boolean
}

export interface WhatsAppTemplates {
  contact: LocalizedText
  product: LocalizedText
  cart: LocalizedText
  repair: LocalizedText
  installation: LocalizedText
}

export interface SiteSettings {
  general: {
    businessName: string
    slogan: LocalizedText
    description: LocalizedText
    address: LocalizedText
    city: string
    mapUrl: string | null
    logoUrl: string | null
    logoDarkUrl: string | null
    logoLightUrl: string | null
    appIconUrl: string | null
    faviconUrl: string | null
    email: string | null
    /** Free text, e.g. "Lun–Sam : 9h–20h". `null` = not configured (hidden). */
    hours: LocalizedText | null
  }
  contact: {
    phones: PhoneContact[]
  }
  whatsapp: {
    /** Id of the `contact.phones` entry used for orders. */
    activeOrderPhoneId: ID | null
    /** Id of the `contact.phones` entry used for general contact & services. */
    contactPhoneId: ID | null
    floatingButton: boolean
    orderingEnabled: boolean
    productOrderEnabled: boolean
    cartOrderEnabled: boolean
    serviceRequestsEnabled: boolean
    templates: WhatsAppTemplates
  }
  appearance: {
    primaryColor: string
    accentColor: string
    navyColor: string
    defaultTheme: 'system' | 'light' | 'dark'
    announcement: { enabled: boolean; items: LocalizedText[] }
    hero: {
      eyebrow: LocalizedText | null
      title: LocalizedText
      subtitle: LocalizedText
      primaryCta: { label: LocalizedText; href: string }
      secondaryCta: { label: LocalizedText; href: string } | null
    }
    footerNote: LocalizedText | null
    advantages: { icon: string; title: LocalizedText; text: LocalizedText }[]
  }
  commerce: {
    minimumOrderAmount: number
    freeDeliveryThreshold: number | null
    pickupEnabled: boolean
    homeDeliveryEnabled: boolean
    pickupInfo: LocalizedText | null
    deliveryInstructions: LocalizedText | null
    orderConfirmationMessage: LocalizedText
    maxQuantityPerItem: number
  }
  social: {
    facebook: string | null
    instagram: string | null
    tiktok: string | null
    youtube: string | null
    other: { label: string; url: string }[]
  }
  seo: {
    siteTitle: LocalizedText
    metaDescription: LocalizedText
    ogImageUrl: string | null
  }
}

/* ───────────── Admin ───────────── */

export type AdminRole = 'super_admin' | 'staff'

export interface AdminUser {
  id: ID
  email: string
  fullName: string | null
  role: AdminRole | null
  createdAt: string
}

export interface MediaAsset {
  id: ID
  url: string
  path: string
  folder: string
  fileName: string
  mimeType: string
  sizeBytes: number
  width: number | null
  height: number | null
  createdAt: string
}

export interface AuditLog {
  id: ID
  actorEmail: string | null
  action: string
  entity: string
  entityId: string | null
  details: Record<string, unknown> | null
  createdAt: string
}

export interface InventoryMovement {
  id: ID
  productId: ID
  delta: number
  reason: 'order' | 'order_cancelled' | 'manual' | 'return' | 'initial'
  orderId: ID | null
  note: string | null
  createdAt: string
}

export interface DashboardStats {
  totalProducts: number
  inStock: number
  outOfStock: number
  lowStock: number
  newOrders: number
  pendingOrders: number
  completedOrders: number
  cancelledOrders: number
  revenue: number
  openServiceRequests: number
  salesByDay: { date: string; revenue: number; orders: number }[]
  ordersByStatus: { status: OrderStatus; count: number }[]
  recentActivity: AuditLog[]
}
