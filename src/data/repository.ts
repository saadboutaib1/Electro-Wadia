import type {
  AdminProduct,
  AdminRole,
  AdminUser,
  AuditLog,
  Banner,
  Brand,
  CatalogFacets,
  Category,
  CheckoutInput,
  ContentPage,
  ContentPageSlug,
  DashboardStats,
  DeliveryZone,
  HomeSection,
  ID,
  InventoryMovement,
  MediaAsset,
  Order,
  OrderReceipt,
  OrderSource,
  OrderStatus,
  Paginated,
  PaymentMethod,
  Product,
  ProductQuery,
  ProductStatus,
  RepairService,
  SearchSuggestion,
  ServiceKind,
  ServiceRequest,
  ServiceRequestInput,
  ServiceRequestStatus,
  SiteSettings,
} from '@/types/domain'

/**
 * Data-access contract. Two implementations:
 *  - `demo`     → fictional data in the browser (development / preview only)
 *  - `supabase` → real PostgreSQL backend protected by Row Level Security
 * UI code depends on these interfaces only, never on a concrete backend.
 */

export interface StorefrontRepository {
  getSettings(): Promise<SiteSettings>
  listCategories(): Promise<Category[]>
  listBrands(): Promise<Brand[]>
  listProducts(query: ProductQuery): Promise<Paginated<Product>>
  getFacets(query: ProductQuery): Promise<CatalogFacets>
  getProductBySlug(slug: string): Promise<Product | null>
  getProductsByIds(ids: ID[]): Promise<Product[]>
  searchSuggestions(term: string): Promise<SearchSuggestion[]>
  listBanners(): Promise<Banner[]>
  listHomeSections(): Promise<HomeSection[]>
  listServices(): Promise<RepairService[]>
  getPage(slug: ContentPageSlug): Promise<ContentPage | null>
  listDeliveryZones(): Promise<DeliveryZone[]>
  listPaymentMethods(): Promise<PaymentMethod[]>
  /** Server recomputes prices, stock and fees. Throws `OrderError`. */
  createOrder(input: CheckoutInput): Promise<OrderReceipt>
  createServiceRequest(input: ServiceRequestInput): Promise<{ id: ID; reference: string }>
}

export interface AdminSession {
  userId: ID
  email: string
  role: AdminRole
  isDemo: boolean
}

export interface AdminListQuery {
  search?: string
  page?: number
  pageSize?: number
}

export interface AdminProductQuery extends AdminListQuery {
  categoryId?: ID
  status?: ProductStatus
  stock?: 'low' | 'out'
}

export interface AdminOrderQuery extends AdminListQuery {
  status?: OrderStatus
  source?: OrderSource
}

export interface AdminRequestQuery extends AdminListQuery {
  status?: ServiceRequestStatus
  kind?: ServiceKind
}

export type AdminProductInput = Omit<
  AdminProduct,
  'id' | 'createdAt' | 'updatedAt' | 'salesCount' | 'isDemo'
> & { id?: ID }

export interface AdminRepository {
  getSession(): Promise<AdminSession | null>
  onAuthChange(cb: () => void): () => void
  signIn(email: string, password: string): Promise<AdminSession>
  signInDemo(): Promise<AdminSession>
  signOut(): Promise<void>
  requestPasswordReset(email: string, redirectTo: string): Promise<void>
  updatePassword(password: string): Promise<void>

  getDashboardStats(): Promise<DashboardStats>

  listProducts(q: AdminProductQuery): Promise<Paginated<AdminProduct>>
  getProduct(id: ID): Promise<AdminProduct | null>
  saveProduct(input: AdminProductInput): Promise<AdminProduct>
  duplicateProduct(id: ID): Promise<AdminProduct>
  setProductsStatus(ids: ID[], status: ProductStatus): Promise<void>
  adjustStock(productId: ID, delta: number, note: string | null): Promise<void>
  listInventoryMovements(productId: ID): Promise<InventoryMovement[]>

  listAllCategories(): Promise<Category[]>
  saveCategory(c: Category): Promise<Category>
  deleteCategory(id: ID): Promise<void>
  reorderCategories(orderedIds: ID[]): Promise<void>
  listAllBrands(): Promise<Brand[]>
  saveBrand(b: Brand): Promise<Brand>
  deleteBrand(id: ID): Promise<void>

  listOrders(q: AdminOrderQuery): Promise<Paginated<Order>>
  getOrder(id: ID): Promise<Order | null>
  updateOrderStatus(id: ID, status: OrderStatus, note: string | null): Promise<void>
  updateOrderNotes(id: ID, internalNotes: string | null): Promise<void>
  exportOrders(q: AdminOrderQuery): Promise<Order[]>

  listAllServices(): Promise<RepairService[]>
  saveService(s: RepairService): Promise<RepairService>
  deleteService(id: ID): Promise<void>
  listServiceRequests(q: AdminRequestQuery): Promise<Paginated<ServiceRequest>>
  updateServiceRequest(
    id: ID,
    patch: { status?: ServiceRequestStatus; internalNotes?: string | null },
  ): Promise<void>

  listAllBanners(): Promise<Banner[]>
  saveBanner(b: Banner): Promise<Banner>
  deleteBanner(id: ID): Promise<void>
  listAllHomeSections(): Promise<HomeSection[]>
  saveHomeSections(sections: HomeSection[]): Promise<void>
  listPages(): Promise<ContentPage[]>
  savePage(p: ContentPage): Promise<void>
  getSettings(): Promise<SiteSettings>
  saveSettings(s: SiteSettings): Promise<void>
  listAllDeliveryZones(): Promise<DeliveryZone[]>
  saveDeliveryZones(zones: DeliveryZone[]): Promise<void>
  listAllPaymentMethods(): Promise<PaymentMethod[]>
  savePaymentMethods(methods: PaymentMethod[]): Promise<void>

  listMedia(folder?: string): Promise<MediaAsset[]>
  uploadMedia(
    file: Blob,
    folder: string,
    fileName: string,
    dims: { width: number; height: number } | null,
  ): Promise<MediaAsset>
  deleteMedia(id: ID): Promise<void>
  /** URLs currently referenced by products, categories, brands, banners and settings. */
  listUsedMediaUrls(): Promise<Set<string>>

  listAdminUsers(): Promise<AdminUser[]>
  setUserRole(userId: ID, role: AdminRole | null): Promise<void>
  listAuditLogs(limit: number): Promise<AuditLog[]>
}

export type OrderErrorCode =
  'stock' | 'invalid' | 'rate_limit' | 'unavailable' | 'minimum' | 'network' | 'unknown'

export class OrderError extends Error {
  readonly code: OrderErrorCode
  readonly productIds: ID[]
  constructor(code: OrderErrorCode, message?: string, productIds: ID[] = []) {
    super(message ?? code)
    this.name = 'OrderError'
    this.code = code
    this.productIds = productIds
  }
}

export class AuthError extends Error {
  readonly code: 'invalid' | 'not_authorized' | 'unknown'
  constructor(code: AuthError['code'], message?: string) {
    super(message ?? code)
    this.name = 'AuthError'
    this.code = code
  }
}
