-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRO WADIA — 0001 · Schema (tables, constraints, indexes)
-- ═══════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ───────────── Enums ─────────────
create type public.app_role as enum ('super_admin', 'staff');
create type public.product_condition as enum ('new', 'used', 'refurbished');
create type public.product_status as enum ('draft', 'published', 'archived');
create type public.availability_mode as enum ('auto', 'on_order', 'unavailable');
create type public.spec_template as enum ('computer', 'charger', 'component', 'screen', 'camera', 'generic');
create type public.order_status as enum ('pending', 'confirmed', 'preparing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned');
create type public.order_source as enum ('website', 'whatsapp');
create type public.delivery_method as enum ('home_delivery', 'store_pickup');
create type public.payment_method_code as enum ('cash_on_delivery', 'pay_in_store');
create type public.service_kind as enum ('repair', 'installation', 'electrical');
create type public.service_request_status as enum ('new', 'in_review', 'quoted', 'in_progress', 'completed', 'cancelled');
create type public.banner_tone as enum ('blue', 'navy', 'orange', 'purple', 'green');
create type public.banner_placement as enum ('hero', 'promo');

-- ───────────── Helpers ─────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Immutable unaccent wrapper (usable in indexes / generated values).
create or replace function public.f_unaccent(text) returns text
language sql immutable parallel safe strict
set search_path = extensions, public
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

-- Search normalisation for French + Arabic (mirrors src/lib/localized.ts → normalizeSearch).
create or replace function public.normalize_search(input text) returns text
language sql immutable parallel safe
as $$
  select lower(
    translate(
      regexp_replace(public.f_unaccent(coalesce(input, '')), '[ً-ٰٟ]', '', 'g'),
      'أإآةى', 'اااهي'
    )
  )
$$;

-- ───────────── Identity ─────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

-- ───────────── Catalog ─────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name_fr text not null check (char_length(name_fr) between 1 and 120),
  name_ar text check (char_length(name_ar) <= 120),
  description_fr text check (char_length(description_fr) <= 2000),
  description_ar text check (char_length(description_ar) <= 2000),
  parent_id uuid references public.categories (id) on delete restrict,
  image_url text check (char_length(image_url) <= 1000),
  icon text not null default 'other' check (char_length(icon) <= 40),
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  is_archived boolean not null default false,
  spec_template public.spec_template not null default 'generic',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_no_self_parent check (parent_id is distinct from id)
);
create index categories_parent_idx on public.categories (parent_id);
create trigger categories_updated before update on public.categories for each row execute function public.set_updated_at();

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name text not null check (char_length(name) between 1 and 80),
  logo_url text check (char_length(logo_url) <= 1000),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger brands_updated before update on public.brands for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  sku text not null unique check (char_length(sku) between 1 and 60),
  brand_id uuid references public.brands (id) on delete set null,
  category_id uuid not null references public.categories (id) on delete restrict,
  name_fr text not null check (char_length(name_fr) between 2 and 200),
  name_ar text check (char_length(name_ar) <= 200),
  short_description_fr text check (char_length(short_description_fr) <= 500),
  short_description_ar text check (char_length(short_description_ar) <= 500),
  description_fr text check (char_length(description_fr) <= 10000),
  description_ar text check (char_length(description_ar) <= 10000),
  price numeric(12, 2) check (price >= 0),
  price_on_request boolean not null default false,
  promo_price numeric(12, 2),
  promo_starts_at timestamptz,
  promo_ends_at timestamptz,
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  availability_mode public.availability_mode not null default 'auto',
  condition public.product_condition not null default 'new',
  warranty_fr text check (char_length(warranty_fr) <= 300),
  warranty_ar text check (char_length(warranty_ar) <= 300),
  is_featured boolean not null default false,
  is_new_arrival boolean not null default false,
  status public.product_status not null default 'draft',
  sales_count integer not null default 0 check (sales_count >= 0),
  seo_title_fr text check (char_length(seo_title_fr) <= 120),
  seo_title_ar text check (char_length(seo_title_ar) <= 120),
  seo_description_fr text check (char_length(seo_description_fr) <= 320),
  seo_description_ar text check (char_length(seo_description_ar) <= 320),
  is_demo boolean not null default false,
  search_document text not null default '',
  -- Generated so the admin can filter low/out-of-stock products server-side.
  stock_level text generated always as (case when stock <= 0 then 'out' when stock <= low_stock_threshold then 'low' else 'ok' end) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_price_required check (price_on_request or price is not null),
  constraint products_promo_valid check (promo_price is null or (price is not null and promo_price > 0 and promo_price < price)),
  constraint products_promo_dates check (promo_starts_at is null or promo_ends_at is null or promo_ends_at > promo_starts_at)
);
create index products_status_category_idx on public.products (status, category_id);
create index products_created_idx on public.products (created_at desc);
create index products_brand_idx on public.products (brand_id);
create index products_featured_idx on public.products (is_featured) where status = 'published';
create index products_search_trgm_idx on public.products using gin (search_document extensions.gin_trgm_ops);
create trigger products_updated before update on public.products for each row execute function public.set_updated_at();

-- Private purchase cost lives in its own table: RLS is row-level, so keeping it
-- separate guarantees the public can never read it.
create table public.product_costs (
  product_id uuid primary key references public.products (id) on delete cascade,
  purchase_cost numeric(12, 2) check (purchase_cost >= 0),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null check (char_length(url) <= 1000),
  alt_fr text check (char_length(alt_fr) <= 200),
  alt_ar text check (char_length(alt_ar) <= 200),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index product_images_product_idx on public.product_images (product_id, sort_order);

create table public.product_specifications (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  key text not null check (char_length(key) between 1 and 80),
  label_fr text not null check (char_length(label_fr) <= 120),
  label_ar text check (char_length(label_ar) <= 120),
  value text not null check (char_length(value) between 1 and 300),
  sort_order integer not null default 0,
  unique (product_id, key)
);
create index product_specs_key_value_idx on public.product_specifications (key, value);

-- ───────────── Commerce ─────────────
create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  city_fr text not null check (char_length(city_fr) between 1 and 120),
  city_ar text check (char_length(city_ar) <= 120),
  fee numeric(10, 2) not null default 0 check (fee >= 0),
  free_threshold numeric(12, 2) check (free_threshold >= 0),
  estimated_delay_fr text check (char_length(estimated_delay_fr) <= 120),
  estimated_delay_ar text check (char_length(estimated_delay_ar) <= 120),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger delivery_zones_updated before update on public.delivery_zones for each row execute function public.set_updated_at();

create table public.payment_methods (
  code public.payment_method_code primary key,
  label_fr text not null check (char_length(label_fr) <= 120),
  label_ar text check (char_length(label_ar) <= 120),
  description_fr text check (char_length(description_fr) <= 500),
  description_ar text check (char_length(description_ar) <= 500),
  is_enabled boolean not null default true,
  delivery_methods public.delivery_method[] not null default '{}',
  sort_order integer not null default 0
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  source public.order_source not null,
  status public.order_status not null default 'pending',
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^\+212[5-7][0-9]{8}$'),
  city text not null check (char_length(city) <= 120),
  delivery_zone_id uuid references public.delivery_zones (id) on delete set null,
  address text check (char_length(address) <= 300),
  notes text check (char_length(notes) <= 500),
  delivery_method public.delivery_method not null,
  payment_method public.payment_method_code not null,
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(12, 2) not null check (total >= 0),
  internal_notes text check (char_length(internal_notes) <= 4000),
  stock_deducted boolean not null default false,
  locale text not null default 'fr' check (locale in ('fr', 'ar')),
  idempotency_key uuid not null unique,
  client_fingerprint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_status_created_idx on public.orders (status, created_at desc);
create index orders_created_idx on public.orders (created_at desc);
create index orders_phone_idx on public.orders (customer_phone, created_at desc);
create trigger orders_updated before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  -- Snapshots: the order stays accurate even if the product changes or is deleted.
  product_name_fr text not null,
  product_name_ar text,
  sku text not null,
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  quantity integer not null check (quantity between 1 and 100),
  line_total numeric(12, 2) not null check (line_total >= 0),
  image_url text
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text check (char_length(note) <= 1000),
  changed_by uuid references auth.users (id) on delete set null,
  changed_by_email text,
  created_at timestamptz not null default now()
);
create index order_history_order_idx on public.order_status_history (order_id, created_at);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  delta integer not null check (delta <> 0),
  reason text not null check (reason in ('order', 'order_cancelled', 'manual', 'return', 'initial')),
  order_id uuid references public.orders (id) on delete set null,
  note text check (char_length(note) <= 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index inventory_movements_product_idx on public.inventory_movements (product_id, created_at desc);

-- ───────────── Services ─────────────
create table public.repair_services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind public.service_kind not null,
  name_fr text not null check (char_length(name_fr) between 2 and 120),
  name_ar text check (char_length(name_ar) <= 120),
  description_fr text check (char_length(description_fr) <= 1000),
  description_ar text check (char_length(description_ar) <= 1000),
  icon text not null default 'wrench',
  image_url text,
  price_from numeric(10, 2) check (price_from >= 0),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger repair_services_updated before update on public.repair_services for each row execute function public.set_updated_at();

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  -- Long, random, non-guessable token reserved for future public repair tracking.
  tracking_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  kind public.service_kind not null,
  service_id uuid references public.repair_services (id) on delete set null,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^\+212[5-7][0-9]{8}$'),
  device_type text not null check (char_length(device_type) between 2 and 120),
  brand_model text check (char_length(brand_model) <= 120),
  description text not null check (char_length(description) between 10 and 1500),
  channel public.order_source not null default 'website',
  status public.service_request_status not null default 'new',
  internal_notes text check (char_length(internal_notes) <= 4000),
  locale text not null default 'fr' check (locale in ('fr', 'ar')),
  idempotency_key uuid not null unique,
  client_fingerprint text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index service_requests_status_idx on public.service_requests (status, created_at desc);
create trigger service_requests_updated before update on public.service_requests for each row execute function public.set_updated_at();

-- ───────────── Content ─────────────
create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title_fr text not null check (char_length(title_fr) <= 160),
  title_ar text check (char_length(title_ar) <= 160),
  subtitle_fr text check (char_length(subtitle_fr) <= 300),
  subtitle_ar text check (char_length(subtitle_ar) <= 300),
  cta_label_fr text check (char_length(cta_label_fr) <= 60),
  cta_label_ar text check (char_length(cta_label_ar) <= 60),
  -- Only relative paths or http(s)/mailto/tel links: never javascript: URLs.
  cta_href text check (cta_href is null or cta_href ~* '^(/[^/]|/$|https?://|mailto:|tel:)'),
  image_url text,
  tone public.banner_tone not null default 'blue',
  placement public.banner_placement not null default 'promo',
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger banners_updated before update on public.banners for each row execute function public.set_updated_at();

create table public.homepage_sections (
  key text primary key check (key in ('categories', 'featured', 'promotions', 'best_sellers', 'new_arrivals', 'gaming', 'laptops', 'accessories', 'repair', 'surveillance', 'advantages', 'contact')),
  title_fr text check (char_length(title_fr) <= 120),
  title_ar text check (char_length(title_ar) <= 120),
  subtitle_fr text check (char_length(subtitle_fr) <= 200),
  subtitle_ar text check (char_length(subtitle_ar) <= 200),
  is_visible boolean not null default true,
  sort_order integer not null default 0,
  category_slug text
);

-- Single-row, typed JSON settings document (validated by the admin UI and by check constraints).
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  data jsonb not null check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 200000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger site_settings_updated before update on public.site_settings for each row execute function public.set_updated_at();

create table public.content_pages (
  slug text primary key check (slug in ('about', 'faq', 'delivery', 'privacy', 'terms', 'returns', 'contact')),
  title_fr text not null check (char_length(title_fr) <= 160),
  title_ar text check (char_length(title_ar) <= 160),
  body_fr text not null default '' check (char_length(body_fr) <= 30000),
  body_ar text check (char_length(body_ar) <= 30000),
  is_approved boolean not null default false,
  seo_description_fr text check (char_length(seo_description_fr) <= 320),
  seo_description_ar text check (char_length(seo_description_ar) <= 320),
  updated_at timestamptz not null default now()
);
create trigger content_pages_updated before update on public.content_pages for each row execute function public.set_updated_at();

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  path text not null unique,
  url text not null,
  folder text not null default 'misc' check (folder in ('products', 'categories', 'brands', 'banners', 'branding', 'misc')),
  file_name text not null check (char_length(file_name) <= 200),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif')),
  size_bytes integer not null check (size_bytes between 1 and 5242880),
  width integer,
  height integer,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index media_assets_folder_idx on public.media_assets (folder, created_at desc);

-- ───────────── Security & audit ─────────────
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_email text,
  action text not null,
  entity text not null,
  entity_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);

-- Rate limiting buckets for anonymous submissions (checkout, service requests).
create table public.rate_limits (
  id bigint generated always as identity primary key,
  bucket text not null,
  fingerprint text not null,
  created_at timestamptz not null default now()
);
create index rate_limits_lookup_idx on public.rate_limits (bucket, fingerprint, created_at desc);
