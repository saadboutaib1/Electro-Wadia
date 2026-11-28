#!/usr/bin/env node
/**
 * Generates SQL seed files from the TypeScript sources of truth:
 *   - supabase/migrations/20260101000005_seed_content.sql  (real initial content, production-safe)
 *   - supabase/seed.sql                                     (FICTIONAL demo data, local/dev only)
 *
 * Usage: node scripts/generate-seed-sql.mjs   (Node ≥ 22.18 / 24 — native TypeScript type stripping)
 */
import { writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_SETTINGS } from '../src/config/default-settings.ts'
import {
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_HOME_SECTIONS,
  INITIAL_PAGES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_SERVICES,
} from '../src/config/initial-content.ts'
import { DEMO_BRANDS, DEMO_PRODUCTS, DEMO_ZONES } from '../src/data/demo/seed.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const q = (v) => (v === null || v === undefined ? 'null' : `'${String(v).replace(/'/g, "''")}'`)
const n = (v) => (v === null || v === undefined ? 'null' : String(Number(v)))
const b = (v) => (v ? 'true' : 'false')
const j = (v) => `${q(JSON.stringify(v))}::jsonb`
const catBySlugId = new Map(INITIAL_CATEGORIES.map((c) => [c.id, c.slug]))
const catRef = (id) =>
  id ? `(select id from public.categories where slug = ${q(catBySlugId.get(id))})` : 'null'

/* ───────────── Production-safe initial content ───────────── */
const content = []
content.push(`-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRO WADIA — 0005 · Initial content (GENERATED — do not edit by hand)
-- Source: src/config/default-settings.ts & src/config/initial-content.ts
-- Regenerate: node scripts/generate-seed-sql.mjs
-- Contains the real business structure only: no products, prices or fake data.
-- Delivery zones/fees are intentionally NOT seeded: configure them in Admin.
-- ═══════════════════════════════════════════════════════════════════════
`)
content.push(
  `insert into public.site_settings (id, data) values (1, ${j(DEFAULT_SETTINGS)})\non conflict (id) do nothing;\n`,
)

// Parents first, then children (they reference parents by slug).
const orderedCats = [...INITIAL_CATEGORIES].sort((a, b2) => (a.parentId ? 1 : 0) - (b2.parentId ? 1 : 0))
for (const c of orderedCats) {
  content.push(
    `insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values (${q(c.slug)}, ${q(c.name.fr)}, ${q(c.name.ar)}, ${catRef(c.parentId)}, ${q(c.icon)}, ${n(c.sortOrder)}, ${b(c.isVisible)}, ${q(c.specTemplate)}) on conflict (slug) do nothing;`,
  )
}
content.push('')
for (const s of INITIAL_SERVICES) {
  content.push(
    `insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values (${q(s.slug)}, ${q(s.kind)}, ${q(s.name.fr)}, ${q(s.name.ar)}, ${q(s.description?.fr)}, ${q(s.description?.ar)}, ${q(s.icon)}, ${n(s.priceFrom)}, ${b(s.isVisible)}, ${n(s.sortOrder)}) on conflict (slug) do nothing;`,
  )
}
content.push('')
for (const h of INITIAL_HOME_SECTIONS) {
  content.push(
    `insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values (${q(h.key)}, ${b(h.isVisible)}, ${n(h.sortOrder)}, ${q(h.categorySlug)}) on conflict (key) do nothing;`,
  )
}
content.push('')
for (const p of INITIAL_PAYMENT_METHODS) {
  content.push(
    `insert into public.payment_methods (code, label_fr, label_ar, description_fr, description_ar, is_enabled, delivery_methods, sort_order) values (${q(p.code)}, ${q(p.label.fr)}, ${q(p.label.ar)}, ${q(p.description?.fr)}, ${q(p.description?.ar)}, ${b(p.isEnabled)}, array[${p.deliveryMethods.map(q).join(', ')}]::public.delivery_method[], ${n(p.sortOrder)}) on conflict (code) do nothing;`,
  )
}
content.push('')
for (const pg of INITIAL_PAGES) {
  content.push(
    `insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values (${q(pg.slug)}, ${q(pg.title.fr)}, ${q(pg.title.ar)}, ${q(pg.body.fr)}, ${q(pg.body.ar)}, ${b(pg.isApproved)}) on conflict (slug) do nothing;`,
  )
}
content.push('')
for (const bn of INITIAL_BANNERS) {
  content.push(
    `insert into public.banners (title_fr, title_ar, subtitle_fr, subtitle_ar, cta_label_fr, cta_label_ar, cta_href, tone, placement, is_visible, sort_order) select ${q(bn.title.fr)}, ${q(bn.title.ar)}, ${q(bn.subtitle?.fr)}, ${q(bn.subtitle?.ar)}, ${q(bn.ctaLabel?.fr)}, ${q(bn.ctaLabel?.ar)}, ${q(bn.ctaHref)}, ${q(bn.tone)}, ${q(bn.placement)}, ${b(bn.isVisible)}, ${n(bn.sortOrder)} where not exists (select 1 from public.banners where title_fr = ${q(bn.title.fr)});`,
  )
}
writeFileSync(resolve(root, 'supabase/migrations/20260101000005_seed_content.sql'), content.join('\n') + '\n')

/* ───────────── Fictional demo data (dev only) ───────────── */
const demo = []
demo.push(`-- ═══════════════════════════════════════════════════════════════════════
-- ⚠️  DEMO / DEVELOPMENT SEED — ENTIRELY FICTIONAL (GENERATED)
-- Brands, products, prices, stock and delivery fees below are INVENTED.
-- Every row is flagged is_demo = true. NEVER run this on the production database.
-- Applied automatically by \`supabase db reset\` on a LOCAL Supabase stack only.
-- Remove later with:  delete from public.products where is_demo; delete from public.delivery_zones where is_demo;
-- ═══════════════════════════════════════════════════════════════════════
`)
for (const br of DEMO_BRANDS) {
  demo.push(
    `insert into public.brands (slug, name, is_visible, sort_order) values (${q(br.slug)}, ${q(br.name)}, true, ${n(br.sortOrder)}) on conflict (slug) do nothing;`,
  )
}
demo.push('')
const brandSlug = new Map(DEMO_BRANDS.map((x) => [x.id, x.slug]))
for (const p of DEMO_PRODUCTS) {
  demo.push(`with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values (${q(p.slug)}, ${q(p.sku)}, (select id from public.brands where slug = ${q(brandSlug.get(p.brandId))}), ${catRef(p.categoryId)}, ${q(p.name.fr)}, ${q(p.name.ar)}, ${q(p.shortDescription?.fr)}, ${q(p.shortDescription?.ar)}, ${q(p.description?.fr)}, ${q(p.description?.ar)}, ${n(p.price)}, ${b(p.priceOnRequest)}, ${n(p.promoPrice)}, ${p.promoPrice ? "now() - interval '10 days'" : 'null'}, ${p.promoPrice ? "now() + interval '20 days'" : 'null'}, ${n(p.stock)}, ${n(p.lowStockThreshold)}, ${q(p.availabilityMode)}, ${q(p.condition)}, ${q(p.warranty?.fr)}, ${q(p.warranty?.ar)}, ${b(p.isFeatured)}, ${b(p.isNewArrival)}, 'published', ${n(p.salesCount)}, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, ${q(p.images[0]?.url)}, ${q(p.name.fr)}, 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, ${n(p.purchaseCost)} from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ${
    p.specs.length
      ? p.specs
          .map((s, i) => `(${q(s.key)}, ${q(s.label.fr)}, ${q(s.label.ar)}, ${q(s.value)}, ${i})`)
          .join(', ')
      : `(null, null, null, null, 0)`
  }) as s(key, label_fr, label_ar, value, ord) where s.key is not null;
`)
}
demo.push('-- Refresh search documents now that specifications exist.')
demo.push('update public.products set updated_at = now() where is_demo;\n')
for (const z of DEMO_ZONES) {
  demo.push(
    `insert into public.delivery_zones (city_fr, city_ar, fee, free_threshold, estimated_delay_fr, estimated_delay_ar, is_active, sort_order, is_demo) values (${q(z.city.fr)}, ${q(z.city.ar)}, ${n(z.fee)}, ${n(z.freeThreshold)}, ${q(z.estimatedDelay?.fr)}, ${q(z.estimatedDelay?.ar)}, true, ${n(z.sortOrder)}, true);`,
  )
}
writeFileSync(resolve(root, 'supabase/seed.sql'), demo.join('\n') + '\n')

console.log('✔ Generated supabase/migrations/20260101000005_seed_content.sql and supabase/seed.sql')
