import type { ProductCondition, ProductQuery, ProductSort } from '@/types/domain'

/**
 * Catalog filters ⇄ URL search params (shareable, back-button friendly, SEO).
 * ?q= &marque=a,b &min= &max= &etat=new,used &stock=1 &promo=1 &tri= &page= &spec.ram_size=16 Go|32 Go
 */
const SORTS: ProductSort[] = ['relevance', 'newest', 'price_asc', 'price_desc', 'popular', 'name']
const CONDS: ProductCondition[] = ['new', 'used', 'refurbished']

const list = (v: string | null) =>
  v
    ? v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : undefined
const num = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined)

export function queryFromParams(p: URLSearchParams): ProductQuery {
  const specs: Record<string, string[]> = {}
  p.forEach((value, key) => {
    if (key.startsWith('spec.') && value) specs[key.slice(5)] = value.split('|').filter(Boolean)
  })
  const sort = p.get('tri') as ProductSort | null
  return {
    search: p.get('q')?.slice(0, 100).trim() || undefined,
    brandSlugs: list(p.get('marque')),
    minPrice: num(p.get('min')),
    maxPrice: num(p.get('max')),
    conditions: list(p.get('etat'))?.filter((c): c is ProductCondition =>
      CONDS.includes(c as ProductCondition),
    ),
    inStockOnly: p.get('stock') === '1' || undefined,
    promoOnly: p.get('promo') === '1' || undefined,
    sort: sort && SORTS.includes(sort) ? sort : undefined,
    page: num(p.get('page')),
    specs: Object.keys(specs).length ? specs : undefined,
  }
}

export function paramsFromQuery(q: ProductQuery): URLSearchParams {
  const p = new URLSearchParams()
  if (q.search) p.set('q', q.search)
  if (q.brandSlugs?.length) p.set('marque', q.brandSlugs.join(','))
  if (q.minPrice != null) p.set('min', String(q.minPrice))
  if (q.maxPrice != null) p.set('max', String(q.maxPrice))
  if (q.conditions?.length) p.set('etat', q.conditions.join(','))
  if (q.inStockOnly) p.set('stock', '1')
  if (q.promoOnly) p.set('promo', '1')
  if (q.sort && q.sort !== (q.search ? 'relevance' : 'newest')) p.set('tri', q.sort)
  if (q.page && q.page > 1) p.set('page', String(q.page))
  Object.entries(q.specs ?? {}).forEach(([k, v]) => v.length && p.set(`spec.${k}`, v.join('|')))
  return p
}

export function countActiveFilters(q: ProductQuery): number {
  return (
    (q.brandSlugs?.length ?? 0) +
    (q.conditions?.length ?? 0) +
    (q.minPrice != null || q.maxPrice != null ? 1 : 0) +
    (q.inStockOnly ? 1 : 0) +
    (q.promoOnly ? 1 : 0) +
    Object.values(q.specs ?? {}).reduce((n, v) => n + v.length, 0)
  )
}
