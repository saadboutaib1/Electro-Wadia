// Database security & business-rule tests.
// Applies every migration + the demo seed to an in-memory PostgreSQL (PGlite),
// emulating Supabase roles (anon/authenticated), auth.uid() and storage, then
// verifies RLS isolation, trusted checkout, stock handling and permissions.
// Run: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { unaccent } from '@electric-sql/pglite/contrib/unaccent'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const projectDir = process.argv[2] ?? fileURLToPath(new URL('../..', import.meta.url))
const db = new PGlite({ extensions: { pg_trgm, pgcrypto, unaccent } })

let failures = 0
const ok = (cond, label) => {
  console.log(`${cond ? '  ✔' : '  ✘'} ${label}`)
  if (!cond) failures++
}
async function expectError(fn, pattern, label) {
  try {
    await fn()
    ok(false, `${label} (no error raised)`)
  } catch (e) {
    ok(pattern.test(e.message), `${label} → "${e.message}"`)
  }
}

// ── Supabase emulation ──
await db.exec(`
  create schema if not exists extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  grant usage on schema public, extensions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  grant usage on schema auth to anon, authenticated;
  grant execute on all functions in schema auth to anon, authenticated;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
`)

const migDir = join(projectDir, 'supabase/migrations')
for (const f of readdirSync(migDir).sort()) {
  try {
    await db.exec(readFileSync(join(migDir, f), 'utf8'))
    console.log(`✔ migration ${f}`)
  } catch (e) {
    console.log(`✘ migration ${f}: ${e.message}`)
    process.exit(1)
  }
}
await db.exec(readFileSync(join(projectDir, 'supabase/seed.sql'), 'utf8'))
console.log('✔ demo seed.sql')

const SUPER = '11111111-1111-4111-8111-111111111111'
const STAFF = '22222222-2222-4222-8222-222222222222'
const OUTSIDER = '33333333-3333-4333-8333-333333333333'
await db.exec(`
  insert into auth.users (id, email) values ('${SUPER}', 'owner@test.local'), ('${STAFF}', 'staff@test.local'), ('${OUTSIDER}', 'random@test.local');
  insert into public.user_roles (user_id, role) values ('${SUPER}', 'super_admin'), ('${STAFF}', 'staff');
`)

async function as(role, uid, fn) {
  await db.exec(
    `reset role; select set_config('request.jwt.claim.sub', '${uid ?? ''}', false); select set_config('request.jwt.claims', '${uid ? JSON.stringify({ sub: uid, email: uid === SUPER ? 'owner@test.local' : 'staff@test.local' }) : ''}', false); set role ${role};`,
  )
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}
const one = async (sql, params) => (await db.query(sql, params)).rows[0]

console.log('\n── Public catalog (anon)')
await as('anon', null, async () => {
  const res = await one(`select public.search_products('{"pageSize": 5}') as r`)
  ok(
    res.r.total > 20 && res.r.items.length === 5,
    `search_products returns published products (total ${res.r.total})`,
  )
  ok(!('purchaseCost' in res.r.items[0]), 'public product JSON has no purchase cost')
  const s = await one(`select public.search_products('{"search": "sentrix camera"}') as r`)
  ok(s.r.total >= 1, `multi-word search works (${s.r.total} result)`)
  const mixed = await one(`select public.search_products('{"search":"16GB أوربكس"}') as r`)
  ok(mixed.r.items.some((p) => p.slug === 'orbix-probook-14-i7'), 'mixed Arabic and English capacity matches 16 Go')
  const sku = await one(`select public.search_products('{"search":"demo-1007","pageSize":1}') as r`)
  ok(sku.r.items[0]?.sku === 'DEMO-1007', 'exact SKU comes first before pagination')
  const ar = await one(`select public.search_products('{"search": "كاميرا"}') as r`)
  ok(ar.r.total >= 1, `Arabic search works (${ar.r.total} results)`)
  const cat = await one(`select public.search_products('{"categorySlug": "composants-informatiques"}') as r`)
  ok(cat.r.total >= 6, `parent category includes subcategories (${cat.r.total})`)
  const sorted = await one(
    `select public.search_products('{"sort": "price_asc", "categorySlug": "pc-portables"}') as r`,
  )
  const prices = sorted.r.items.map((i) => Number(i.promoPrice ?? i.price))
  ok(
    prices.every((p, i) => i === 0 || p >= prices[i - 1]),
    'price_asc sorting',
  )
  const facets = await one(`select public.catalog_facets('{"categorySlug": "pc-portables"}') as r`)
  ok(
    facets.r.brands.length >= 2 && facets.r.specs.length >= 1,
    `facets: ${facets.r.brands.length} brands, ${facets.r.specs.length} spec groups`,
  )
  const specFilter = await one(
    `select public.search_products('{"categorySlug": "pc-portables", "specs": {"ram_size": ["16 Go"]}}') as r`,
  )
  ok(
    specFilter.r.items.every((i) => i.specs.some((sp) => sp.key === 'ram_size' && sp.value === '16 Go')),
    `spec filter (${specFilter.r.total})`,
  )
  const costs = await db.query('select * from public.product_costs')
  ok(costs.rows.length === 0, 'anon cannot read purchase costs')
  const orders = await db.query('select * from public.orders')
  ok(orders.rows.length === 0, 'anon cannot read orders')
  await expectError(
    () =>
      db.query(
        `insert into public.orders (reference, source, customer_name, customer_phone, city, delivery_method, payment_method, subtotal, total, idempotency_key) values ('X','website','Hack','+212600000000','x','store_pickup','pay_in_store',0,0,gen_random_uuid())`,
      ),
    /permission denied|row-level security/,
    'anon cannot insert orders directly',
  )
  await expectError(
    () => db.query(`update public.products set price = 1`),
    /permission denied/,
    'anon cannot update products',
  )
  await expectError(
    () => db.query(`update public.site_settings set data = '{}'`),
    /permission denied/,
    'anon cannot update settings',
  )
  await expectError(
    () => db.query(`select public.admin_dashboard_stats()`),
    /permission denied|forbidden/,
    'anon cannot call admin RPCs',
  )
  await expectError(
    () => db.query(`select public.order_receipt(gen_random_uuid())`),
    /permission denied/,
    'anon cannot call internal order_receipt',
  )
})

const ids = (
  await db.query(
    `select id, slug, stock, price, promo_price, sales_count from public.products where slug in ('nexo-ram-ddr4-16go', 'nexo-ssd-nvme-1to', 'kestrel-workstation-i7', 'nexo-ram-ddr4-8go-sodimm')`,
  )
).rows
const bySlug = Object.fromEntries(ids.map((r) => [r.slug, r]))
const zone = (await db.query(`select id, fee from public.delivery_zones where city_fr = 'Settat'`)).rows[0]

console.log('\n── Trusted checkout (anon)')
const key = crypto.randomUUID()
const payload = (k, items, extra = {}) =>
  JSON.stringify({
    idempotencyKey: k,
    source: 'website',
    customerName: 'Test Client',
    customerPhone: '06 12 34 56 78',
    deliveryMethod: 'home_delivery',
    deliveryZoneId: zone.id,
    address: 'Rue de test 12',
    notes: null,
    paymentMethod: 'cash_on_delivery',
    locale: 'fr',
    items,
    ...extra,
  })
let receipt
await as('anon', null, async () => {
  receipt = (
    await one(`select public.create_order($1::jsonb) as r`, [
      payload(key, [{ productId: bySlug['nexo-ram-ddr4-16go'].id, quantity: 2, unitPrice: 1 }]),
    ])
  ).r
  ok(/^EW-\d{6}-[0-9A-F]{6}$/.test(receipt.reference), `order reference ${receipt.reference}`)
  ok(
    Number(receipt.subtotal) === 2 * Number(bySlug['nexo-ram-ddr4-16go'].price),
    `server recomputed subtotal (${receipt.subtotal} DH, client sent unitPrice 1)`,
  )
  ok(Number(receipt.deliveryFee) === Number(zone.fee), `delivery fee from zone (${receipt.deliveryFee} DH)`)
  const again = (
    await one(`select public.create_order($1::jsonb) as r`, [
      payload(key, [{ productId: bySlug['nexo-ram-ddr4-16go'].id, quantity: 2 }]),
    ])
  ).r
  ok(again.reference === receipt.reference, 'idempotent retry returns the same order')
  const big = (
    await one(`select public.create_order($1::jsonb) as r`, [
      payload(crypto.randomUUID(), [{ productId: bySlug['nexo-ssd-nvme-1to'].id, quantity: 2 }]),
    ])
  ).r
  ok(
    Number(big.subtotal) === 2 * Number(bySlug['nexo-ssd-nvme-1to'].promo_price),
    `active promo price applied (${big.subtotal} DH)`,
  )
  ok(Number(big.deliveryFee) === 0, 'free delivery above zone threshold')
  await expectError(
    () =>
      db.query(`select public.create_order($1::jsonb)`, [
        payload(crypto.randomUUID(), [{ productId: bySlug['nexo-ram-ddr4-8go-sodimm'].id, quantity: 5 }]),
      ]),
    /^stock:/,
    'quantity above stock is rejected',
  )
  await expectError(
    () =>
      db.query(`select public.create_order($1::jsonb)`, [
        payload(crypto.randomUUID(), [{ productId: bySlug['kestrel-workstation-i7'].id, quantity: 1 }]),
      ]),
    /^stock:/,
    '"prix sur demande" product cannot be ordered',
  )
  await expectError(
    () =>
      db.query(`select public.create_order($1::jsonb)`, [
        payload(crypto.randomUUID(), [{ productId: bySlug['nexo-ram-ddr4-16go'].id, quantity: 1 }], {
          customerPhone: '12345',
        }),
      ]),
    /invalid/,
    'invalid phone is rejected',
  )
  await expectError(
    () =>
      db.query(`select public.create_order($1::jsonb)`, [
        payload(crypto.randomUUID(), [{ productId: bySlug['nexo-ram-ddr4-16go'].id, quantity: 1 }], {
          website: 'bot',
        }),
      ]),
    /invalid/,
    'honeypot is rejected',
  )
  await expectError(
    () =>
      db.query(`select public.create_order($1::jsonb)`, [
        payload(crypto.randomUUID(), [{ productId: bySlug['nexo-ram-ddr4-16go'].id, quantity: 1 }], {
          paymentMethod: 'pay_in_store',
        }),
      ]),
    /invalid/,
    'payment method incompatible with delivery is rejected',
  )
  const sr = (
    await one(`select public.create_service_request($1::jsonb) as r`, [
      JSON.stringify({
        idempotencyKey: crypto.randomUUID(),
        kind: 'repair',
        serviceId: null,
        customerName: 'Test',
        customerPhone: '0712345678',
        deviceType: 'PC portable',
        brandModel: null,
        description: 'Écran cassé depuis hier',
        channel: 'website',
        locale: 'fr',
      }),
    ])
  ).r
  ok(/^SR-/.test(sr.reference), `service request created (${sr.reference})`)
})
const stockAfterOrder = (await one(`select stock from public.products where slug = 'nexo-ram-ddr4-16go'`))
  .stock
ok(stockAfterOrder === bySlug['nexo-ram-ddr4-16go'].stock, 'pending order does not deduct stock')

console.log('\n── Staff operations')
await as('authenticated', STAFF, async () => {
  const visible = await db.query('select count(*)::int as c from public.orders')
  ok(visible.rows[0].c >= 2, `staff can read orders (${visible.rows[0].c})`)
  await db.query(`select public.admin_update_order_status($1, 'confirmed', 'ok')`, [receipt.orderId])
  const p = await one(`select stock, sales_count from public.products where slug = 'nexo-ram-ddr4-16go'`)
  ok(
    p.stock === bySlug['nexo-ram-ddr4-16go'].stock - 2,
    `confirmation deducts stock (${bySlug['nexo-ram-ddr4-16go'].stock} → ${p.stock})`,
  )
  await db.query(`select public.admin_update_order_status($1, 'preparing', null)`, [receipt.orderId])
  const p2 = await one(`select stock from public.products where slug = 'nexo-ram-ddr4-16go'`)
  ok(p2.stock === p.stock, 'further fulfilment steps do not deduct twice')
  await expectError(
    () => db.query(`select public.admin_update_order_status($1, 'pending', null)`, [receipt.orderId]),
    /invalid_transition/,
    'invalid transition rejected',
  )
  await db.query(`select public.admin_update_order_status($1, 'cancelled', 'client injoignable')`, [
    receipt.orderId,
  ])
  const p3 = await one(`select stock from public.products where slug = 'nexo-ram-ddr4-16go'`)
  ok(p3.stock === bySlug['nexo-ram-ddr4-16go'].stock, 'cancellation restores stock exactly once')
  const hist = await db.query(
    'select to_status from public.order_status_history where order_id = $1 order by created_at, to_status',
    [receipt.orderId],
  )
  ok(hist.rows.length === 4, `status history recorded (${hist.rows.map((r) => r.to_status).join(' → ')})`)
  await expectError(
    () => db.query(`update public.orders set status = 'delivered' where id = $1`, [receipt.orderId]),
    /permission denied/,
    'staff cannot bypass the status RPC',
  )
  await db.query(`update public.orders set internal_notes = 'Rappeler demain' where id = $1`, [
    receipt.orderId,
  ])
  ok(true, 'staff can edit internal notes')
  await expectError(
    () => db.query(`update public.products set stock = 999 where slug = 'nexo-ram-ddr4-16go'`),
    /permission denied/,
    'staff cannot set stock without an inventory movement',
  )
  await db.query(
    `select public.admin_adjust_stock((select id from public.products where slug = 'nexo-ram-ddr4-16go'), 5, 'Réception')`,
  )
  ok(
    (await one(`select count(*)::int c from public.inventory_movements where reason = 'manual'`)).c >= 1,
    'manual stock adjustment logged',
  )
  const upd = await db.query(`update public.site_settings set data = data where id = 1`)
  ok(upd.affectedRows === 0, 'staff cannot modify settings (super admin only)')
  const pid = await one(`select public.admin_save_product($1::jsonb) as id`, [
    JSON.stringify({
      slug: 'produit-test',
      sku: 'TEST-1',
      categoryId: (await one(`select id from public.categories where slug = 'ram'`)).id,
      name: { fr: 'Produit test', ar: null },
      price: 100,
      priceOnRequest: false,
      promoPrice: null,
      stock: 4,
      lowStockThreshold: 2,
      availabilityMode: 'auto',
      condition: 'new',
      isFeatured: false,
      isNewArrival: true,
      status: 'draft',
      purchaseCost: 60,
      images: [{ url: 'https://example.com/a.webp', alt: { fr: 'a' } }],
      specs: [{ key: 'capacity', label: { fr: 'Capacité' }, value: '32 Go' }],
    }),
  ])
  ok(!!pid.id, 'admin_save_product creates a product atomically')
  const sd = await one(`select search_document from public.products where id = $1`, [pid.id])
  ok(sd.search_document.includes('32 go'), 'search document includes specification values')
  const stats = await one('select public.admin_dashboard_stats() as s')
  ok(stats.s.salesByDay.length === 30 && stats.s.ordersByStatus.length === 8, 'dashboard stats RPC')
  await expectError(
    () => db.query('select * from public.admin_list_users()'),
    /forbidden/,
    'staff cannot list users',
  )
})
await as('anon', null, async () => {
  const draft = await db.query(`select * from public.products where slug = 'produit-test'`)
  ok(draft.rows.length === 0, 'draft products are invisible to the public')
  const search = await one(`select public.search_products('{"search":"test-1"}') as r`)
  ok(search.r.total === 0, 'public search excludes draft products')
})
await as('authenticated', STAFF, async () => {
  const draft = await one(`select id, category_id from public.products where slug = 'produit-test'`)
  await db.query(`select public.admin_save_product($1::jsonb)`, [
    JSON.stringify({
      id: draft.id,
      categoryId: draft.category_id,
      slug: 'produit-test',
      sku: 'TEST-1',
      name: { fr: 'Mémoire édition vérification' },
      condition: 'new',
      availabilityMode: 'auto',
      price: 100,
      stock: 4,
      status: 'published',
      specs: [{ key: 'capacity', label: { fr: 'Capacité' }, value: '64 Go' }],
    }),
  ])
})
await as('anon', null, async () => {
  const updated = await one(`select public.search_products('{"search":"64GB verification"}') as r`)
  ok(updated.r.items[0]?.sku === 'TEST-1', 'public search finds the newly published name and specification')
  const old = await one(`select public.search_products('{"search":"32GB test-1"}') as r`)
  ok(old.r.total === 0, 'public search drops the previous specification after editing')
})

console.log('\n── Super admin & outsider')
await as('authenticated', SUPER, async () => {
  const upd = await db.query(
    `update public.site_settings set data = jsonb_set(data, '{general,email}', '"contact@test.local"') where id = 1`,
  )
  ok(upd.affectedRows === 1, 'super admin can modify settings')
  await expectError(
    () => db.query(`select public.admin_set_role($1, 'staff')`, [SUPER]),
    /cannot_demote_self/,
    'super admin cannot demote themselves',
  )
  const users = await db.query('select * from public.admin_list_users()')
  ok(users.rows.length === 3, 'super admin lists users')
  const logs = await db.query('select count(*)::int c from public.audit_logs')
  ok(logs.rows[0].c > 0, `audit log populated (${logs.rows[0].c} entries)`)
  const pii = await db.query(`select details::text from public.audit_logs where entity = 'orders'`)
  ok(
    pii.rows.every((r) => !r.details.includes('+212')),
    'audit log contains no customer phone numbers',
  )
})
await as('authenticated', OUTSIDER, async () => {
  const o = await db.query('select * from public.orders')
  ok(o.rows.length === 0, 'authenticated user without role cannot read orders')
  await expectError(
    () => db.query(`select public.admin_update_order_status($1, 'confirmed', null)`, [receipt.orderId]),
    /forbidden/,
    'user without role cannot change orders',
  )
})

console.log('\n── Rate limiting')
await as('anon', null, async () => {
  let blocked = false
  for (let i = 0; i < 6; i++) {
    try {
      await db.query(`select public.create_service_request($1::jsonb)`, [
        JSON.stringify({
          idempotencyKey: crypto.randomUUID(),
          kind: 'installation',
          customerName: 'Spam',
          customerPhone: '0612345678',
          deviceType: 'Caméras',
          description: 'Demande répétée numéro ' + i,
          channel: 'website',
          locale: 'fr',
        }),
      ])
    } catch (e) {
      if (/rate_limit/.test(e.message)) blocked = true
    }
  }
  ok(blocked, 'repeated anonymous submissions are rate limited')
})

console.log(failures ? `\n✘ ${failures} check(s) failed` : '\n✔ All database checks passed')
process.exit(failures ? 1 : 0)
