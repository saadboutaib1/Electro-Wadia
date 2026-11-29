import { normalizeSearch } from '@/lib/localized'
import { effectivePrice, isPromoActive, stockState } from '@/lib/pricing'
import { FILTERABLE_SPEC_KEYS } from '@/lib/spec-templates'
import type {
  Brand,
  CatalogFacets,
  Category,
  Paginated,
  Product,
  ProductQuery,
  SearchSuggestion,
} from '@/types/domain'

/**
 * Pure catalog query engine used by the demo backend. The Supabase backend
 * implements the same semantics in SQL (`public.search_products`).
 */

export const DEFAULT_PAGE_SIZE = 24

/** A category slug matches itself and all its descendants. */
export function categoryScope(categories: Category[], slug: string): Set<string> {
  const root = categories.find((c) => c.slug === slug)
  if (!root) return new Set()
  const ids = new Set([root.id])
  let grew = true
  while (grew) {
    grew = false
    for (const c of categories) {
      if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) {
        ids.add(c.id)
        grew = true
      }
    }
  }
  return ids
}

function haystack(p: Product, brands: Map<string, Brand>, categories: Map<string, Category>): string {
  const cat = categories.get(p.categoryId)
  return normalizeSearch(
    [
      p.name.fr,
      p.name.ar,
      p.sku,
      brands.get(p.brandId ?? '')?.name,
      cat?.name.fr,
      cat?.name.ar,
      p.shortDescription?.fr,
      p.shortDescription?.ar,
      ...p.specs.map((s) => s.value),
    ]
      .filter(Boolean)
      .join(' '),
  )
}

function normalizeCatalogUnits(text: string): string {
  return text.replace(/\b(\d+)\s*([kmgt])[bo]\b/g, '$1$2b')
}

export function matchesSearch(text: string, term: string): boolean {
  const words = normalizeCatalogUnits(normalizeSearch(term)).split(/\s+/).filter(Boolean)
  const document = normalizeCatalogUnits(text)
  return words.every((w) => document.includes(w))
}

function rankSearch(products: Product[], brands: Brand[], term: string): Product[] {
  const query = normalizeSearch(term)
  const brandNames = new Map(brands.map((brand) => [brand.id, normalizeSearch(brand.name)]))
  const rank = (product: Product) => {
    if (normalizeSearch(product.sku) === query) return 3
    if (matchesSearch(normalizeSearch(`${product.name.fr} ${product.name.ar ?? ''}`), query)) return 2
    if (matchesSearch(brandNames.get(product.brandId ?? '') ?? '', query)) return 1
    return 0
  }
  return products
    .map((product) => ({ product, score: rank(product) }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.product.salesCount - a.product.salesCount ||
        b.product.createdAt.localeCompare(a.product.createdAt) ||
        a.product.id.localeCompare(b.product.id),
    )
    .map(({ product }) => product)
}

const sortPrice = (p: Product) => effectivePrice(p) ?? Number.POSITIVE_INFINITY

export function filterProducts(
  products: Product[],
  categories: Category[],
  brands: Brand[],
  q: ProductQuery,
  options: { ignore?: 'brand' | 'price' | 'specs' } = {},
): Product[] {
  const brandMap = new Map(brands.map((b) => [b.id, b]))
  const catMap = new Map(categories.map((c) => [c.id, c]))
  const scope = q.categorySlug ? categoryScope(categories, q.categorySlug) : null
  const brandIds =
    q.brandSlugs?.length && options.ignore !== 'brand'
      ? new Set(brands.filter((b) => q.brandSlugs?.includes(b.slug)).map((b) => b.id))
      : null
  const ids = q.ids ? new Set(q.ids) : null

  return products.filter((p) => {
    if (p.status !== 'published') return false
    if (ids && !ids.has(p.id)) return false
    if (scope && !scope.has(p.categoryId)) return false
    if (brandIds && !brandIds.has(p.brandId ?? '')) return false
    if (q.conditions?.length && !q.conditions.includes(p.condition)) return false
    if (q.inStockOnly && !['in_stock', 'low_stock'].includes(stockState(p))) return false
    if (q.promoOnly && !isPromoActive(p)) return false
    if (q.newOnly && !p.isNewArrival) return false
    if (q.featuredOnly && !p.isFeatured) return false
    if (options.ignore !== 'price' && (q.minPrice != null || q.maxPrice != null)) {
      const price = effectivePrice(p)
      if (price == null) return false
      if (q.minPrice != null && price < q.minPrice) return false
      if (q.maxPrice != null && price > q.maxPrice) return false
    }
    if (options.ignore !== 'specs' && q.specs) {
      for (const [key, values] of Object.entries(q.specs)) {
        if (!values.length) continue
        const spec = p.specs.find((s) => s.key === key)
        if (!spec || !values.includes(spec.value)) return false
      }
    }
    if (q.search?.trim() && !matchesSearch(haystack(p, brandMap, catMap), q.search)) return false
    return true
  })
}

export function sortProducts(products: Product[], sort: ProductQuery['sort'] = 'newest'): Product[] {
  const list = [...products]
  switch (sort) {
    case 'price_asc':
      return list.sort((a, b) => sortPrice(a) - sortPrice(b))
    case 'price_desc':
      return list.sort((a, b) => (effectivePrice(b) ?? -1) - (effectivePrice(a) ?? -1))
    case 'popular':
      return list.sort((a, b) => b.salesCount - a.salesCount || +b.isFeatured - +a.isFeatured)
    case 'name':
      return list.sort((a, b) => a.name.fr.localeCompare(b.name.fr, 'fr'))
    default:
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }
}

export function paginate<T>(items: T[], page = 1, pageSize = DEFAULT_PAGE_SIZE): Paginated<T> {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const safePage = Math.min(Math.max(1, page), pageCount)
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    total: items.length,
    page: safePage,
    pageSize,
    pageCount,
  }
}

export function queryProducts(
  products: Product[],
  categories: Category[],
  brands: Brand[],
  q: ProductQuery,
): Paginated<Product> {
  const matches = filterProducts(products, categories, brands, q)
  const sorted =
    q.search?.trim() && (!q.sort || q.sort === 'relevance')
      ? rankSearch(matches, brands, q.search)
      : sortProducts(matches, q.sort)
  return paginate(sorted, q.page, q.pageSize)
}

export function computeFacets(
  products: Product[],
  categories: Category[],
  brands: Brand[],
  q: ProductQuery,
): CatalogFacets {
  const forBrands = filterProducts(products, categories, brands, q, { ignore: 'brand' })
  const forPrice = filterProducts(products, categories, brands, q, { ignore: 'price' })
  const forSpecs = filterProducts(products, categories, brands, q, { ignore: 'specs' })

  const brandCounts = new Map<string, number>()
  forBrands.forEach((p) => p.brandId && brandCounts.set(p.brandId, (brandCounts.get(p.brandId) ?? 0) + 1))

  const prices = forPrice.map((p) => effectivePrice(p)).filter((n): n is number => n != null)

  const specMap = new Map<string, { label: Product['specs'][number]['label']; values: Map<string, number> }>()
  for (const p of forSpecs) {
    for (const s of p.specs) {
      if (!FILTERABLE_SPEC_KEYS.has(s.key) || !s.value.trim()) continue
      const entry = specMap.get(s.key) ?? { label: s.label, values: new Map() }
      entry.values.set(s.value, (entry.values.get(s.value) ?? 0) + 1)
      specMap.set(s.key, entry)
    }
  }

  return {
    brands: brands
      .filter((b) => brandCounts.has(b.id))
      .map((brand) => ({ brand, count: brandCounts.get(brand.id) ?? 0 }))
      .sort((a, b) => b.count - a.count || a.brand.name.localeCompare(b.brand.name)),
    priceRange: {
      min: prices.length ? Math.floor(Math.min(...prices)) : 0,
      max: prices.length ? Math.ceil(Math.max(...prices)) : 0,
    },
    specs: [...specMap.entries()]
      .filter(([, v]) => v.values.size > 1)
      .map(([key, v]) => ({
        key,
        label: v.label,
        values: [...v.values.entries()]
          .map(([value, count]) => ({ value, count }))
          .sort((a, b) => a.value.localeCompare(b.value, 'fr', { numeric: true })),
      })),
  }
}

export function buildSuggestions(
  products: Product[],
  categories: Category[],
  brands: Brand[],
  term: string,
  productsAlreadyRanked = false,
): SearchSuggestion[] {
  if (normalizeSearch(term).length < 2) return []
  const cats: SearchSuggestion[] = categories
    .filter(
      (c) =>
        c.isVisible &&
        !c.isArchived &&
        matchesSearch(normalizeSearch(`${c.name.fr} ${c.name.ar ?? ''}`), term),
    )
    .slice(0, 3)
    .map((c) => ({ kind: 'category', id: c.id, slug: c.slug, label: c.name }))
  const brs: SearchSuggestion[] = brands
    .filter((b) => b.isVisible && matchesSearch(normalizeSearch(b.name), term))
    .slice(0, 3)
    .map((b) => ({ kind: 'brand', id: b.id, slug: b.slug, label: b.name }))
  const ranked = productsAlreadyRanked
    ? products
    : queryProducts(products, categories, brands, { search: term, pageSize: 6 }).items
  const prods: SearchSuggestion[] = ranked.slice(0, 6).map((p) => ({
    kind: 'product',
    id: p.id,
    slug: p.slug,
    label: p.name,
    sku: p.sku,
    imageUrl: p.images[0]?.url ?? null,
    price: effectivePrice(p),
    stockState: stockState(p),
    stock: p.stock,
  }))
  return [...prods, ...cats, ...brs]
}
