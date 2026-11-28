-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRO WADIA — 0002 · Functions: authorization helpers, catalog search,
-- trusted checkout & service requests, admin operations, triggers.
-- ═══════════════════════════════════════════════════════════════════════

-- ───────────── Authorization helpers ─────────────
create or replace function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public
as $$ select role from public.user_roles where user_id = auth.uid() $$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.uid()) $$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'super_admin') $$;

create or replace function public.assert_staff() returns void
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_staff() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

-- ───────────── Profiles ─────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

create trigger on_auth_user_created
  after insert or update of email on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Search document maintenance ─────────────
create or replace function public.products_search_document() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_brand text;
  v_cat_fr text;
  v_cat_ar text;
begin
  select name into v_brand from public.brands where id = new.brand_id;
  select name_fr, name_ar into v_cat_fr, v_cat_ar from public.categories where id = new.category_id;
  new.search_document := public.normalize_search(concat_ws(' ',
    new.name_fr, new.name_ar, new.sku, v_brand, v_cat_fr, v_cat_ar,
    new.short_description_fr, new.short_description_ar,
    (select string_agg(value, ' ') from public.product_specifications where product_id = new.id)
  ));
  return new;
end $$;

create trigger products_search_document_trg
  before insert or update on public.products
  for each row execute function public.products_search_document();

-- ───────────── Pricing (mirrors src/lib/pricing.ts) ─────────────
create or replace function public.effective_price(p public.products) returns numeric
language sql stable
as $$
  select case
    when p.price_on_request or p.price is null then null
    when p.promo_price is not null and p.promo_price > 0 and p.promo_price < p.price
      and (p.promo_starts_at is null or p.promo_starts_at <= now())
      and (p.promo_ends_at is null or p.promo_ends_at >= now())
      then p.promo_price
    else p.price
  end
$$;

create or replace function public.compute_delivery_fee(p_method public.delivery_method, p_zone public.delivery_zones, p_subtotal numeric, p_global_threshold numeric)
returns numeric
language sql immutable
as $$
  select case
    when p_method = 'store_pickup' or p_zone.id is null then 0
    when coalesce(p_zone.free_threshold, p_global_threshold) is not null
      and coalesce(p_zone.free_threshold, p_global_threshold) > 0
      and p_subtotal >= coalesce(p_zone.free_threshold, p_global_threshold) then 0
    else round(p_zone.fee, 2)
  end
$$;

-- Public JSON representation of a product (never includes the purchase cost).
create or replace function public.product_json(p public.products) returns jsonb
language sql stable
as $$
  select jsonb_build_object(
    'id', p.id, 'slug', p.slug, 'sku', p.sku, 'brandId', p.brand_id, 'categoryId', p.category_id,
    'name', jsonb_build_object('fr', p.name_fr, 'ar', p.name_ar),
    'shortDescription', case when p.short_description_fr is null then null else jsonb_build_object('fr', p.short_description_fr, 'ar', p.short_description_ar) end,
    'description', case when p.description_fr is null then null else jsonb_build_object('fr', p.description_fr, 'ar', p.description_ar) end,
    'images', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'url', i.url, 'alt', jsonb_build_object('fr', coalesce(i.alt_fr, p.name_fr), 'ar', i.alt_ar), 'sortOrder', i.sort_order) order by i.sort_order) from public.product_images i where i.product_id = p.id), '[]'::jsonb),
    'price', p.price, 'priceOnRequest', p.price_on_request, 'promoPrice', p.promo_price,
    'promoStartsAt', p.promo_starts_at, 'promoEndsAt', p.promo_ends_at,
    'stock', p.stock, 'lowStockThreshold', p.low_stock_threshold, 'availabilityMode', p.availability_mode,
    'condition', p.condition,
    'warranty', case when p.warranty_fr is null then null else jsonb_build_object('fr', p.warranty_fr, 'ar', p.warranty_ar) end,
    'specs', coalesce((select jsonb_agg(jsonb_build_object('key', s.key, 'label', jsonb_build_object('fr', s.label_fr, 'ar', s.label_ar), 'value', s.value, 'sortOrder', s.sort_order) order by s.sort_order) from public.product_specifications s where s.product_id = p.id), '[]'::jsonb),
    'isFeatured', p.is_featured, 'isNewArrival', p.is_new_arrival, 'status', p.status, 'salesCount', p.sales_count,
    'seoTitle', case when p.seo_title_fr is null then null else jsonb_build_object('fr', p.seo_title_fr, 'ar', p.seo_title_ar) end,
    'seoDescription', case when p.seo_description_fr is null then null else jsonb_build_object('fr', p.seo_description_fr, 'ar', p.seo_description_ar) end,
    'isDemo', p.is_demo, 'createdAt', p.created_at, 'updatedAt', p.updated_at
  )
$$;

-- ───────────── Catalog search (mirrors src/data/catalog-query.ts) ─────────────
-- `p_ignore` lets facets be computed while ignoring their own filter.
create or replace function public.filtered_products(params jsonb, p_ignore text default '')
returns setof public.products
language plpgsql stable security invoker set search_path = public
as $$
declare
  v_ignore text := coalesce(p_ignore, '');
  v_search text := nullif(trim(params ->> 'search'), '');
  v_cat text := nullif(params ->> 'categorySlug', '');
  v_brands text[] := array(select jsonb_array_elements_text(coalesce(params -> 'brandSlugs', '[]'::jsonb)));
  v_conditions text[] := array(select jsonb_array_elements_text(coalesce(params -> 'conditions', '[]'::jsonb)));
  v_ids uuid[] := array(select (jsonb_array_elements_text(coalesce(params -> 'ids', '[]'::jsonb)))::uuid);
  v_min numeric := (params ->> 'minPrice')::numeric;
  v_max numeric := (params ->> 'maxPrice')::numeric;
  v_specs jsonb := coalesce(params -> 'specs', '{}'::jsonb);
  v_words text[];
begin
  if v_search is not null then
    v_words := regexp_split_to_array(public.normalize_search(left(v_search, 100)), '\s+');
  end if;

  return query
  with recursive scope as (
    select c.id from public.categories c where v_cat is not null and c.slug = v_cat
    union
    select c.id from public.categories c join scope s on c.parent_id = s.id
  )
  select p.* from public.products p
  where p.status = 'published'
    and (v_cat is null or p.category_id in (select id from scope))
    and (cardinality(v_ids) = 0 or p.id = any (v_ids))
    and (v_ignore = 'brand' or cardinality(v_brands) = 0 or p.brand_id in (select b.id from public.brands b where b.slug = any (v_brands)))
    and (cardinality(v_conditions) = 0 or p.condition::text = any (v_conditions))
    and (coalesce((params ->> 'inStockOnly')::boolean, false) = false or (p.stock > 0 and p.availability_mode <> 'unavailable'))
    and (coalesce((params ->> 'promoOnly')::boolean, false) = false or (public.effective_price(p) is not null and public.effective_price(p) < p.price))
    and (coalesce((params ->> 'newOnly')::boolean, false) = false or p.is_new_arrival)
    and (coalesce((params ->> 'featuredOnly')::boolean, false) = false or p.is_featured)
    and (v_ignore = 'price' or (v_min is null and v_max is null) or (
      public.effective_price(p) is not null
      and (v_min is null or public.effective_price(p) >= v_min)
      and (v_max is null or public.effective_price(p) <= v_max)))
    and (v_ignore = 'specs' or not exists (
      select 1 from jsonb_each(v_specs) f
      where jsonb_typeof(f.value) = 'array' and jsonb_array_length(f.value) > 0
        and not exists (
          select 1 from public.product_specifications ps
          where ps.product_id = p.id and ps.key = f.key
            and ps.value in (select jsonb_array_elements_text(f.value)))))
    and (v_words is null or not exists (
      select 1 from unnest(v_words) w where w <> '' and position(w in p.search_document) = 0));
end $$;

create or replace function public.search_products(params jsonb) returns jsonb
language plpgsql stable security invoker set search_path = public
as $$
declare
  v_sort text := coalesce(params ->> 'sort', 'newest');
  v_page int := greatest(1, coalesce((params ->> 'page')::int, 1));
  v_size int := least(60, greatest(1, coalesce((params ->> 'pageSize')::int, 24)));
  v_total int;
  v_items jsonb;
begin
  select count(*) into v_total from public.filtered_products(params);

  select coalesce(jsonb_agg(public.product_json(x.prod) order by x.rn), '[]'::jsonb) into v_items
  from (
    select p as prod, row_number() over (order by
      case when v_sort = 'price_asc' then public.effective_price(p) end asc nulls last,
      case when v_sort = 'price_desc' then public.effective_price(p) end desc nulls last,
      case when v_sort = 'popular' then p.sales_count end desc,
      case when v_sort = 'popular' then p.is_featured::int end desc,
      case when v_sort = 'name' then p.name_fr end asc,
      p.created_at desc) as rn
    from public.filtered_products(params) p
    order by rn
    limit v_size offset (v_page - 1) * v_size
  ) x;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'pageSize', v_size,
    'pageCount', greatest(1, ceil(v_total::numeric / v_size)::int));
end $$;

create or replace function public.catalog_facets(params jsonb) returns jsonb
language sql stable security invoker set search_path = public
as $$
  select jsonb_build_object(
    'brands', coalesce((
      select jsonb_agg(jsonb_build_object('brand', jsonb_build_object('id', b.id, 'slug', b.slug, 'name', b.name, 'logoUrl', b.logo_url, 'isVisible', b.is_visible, 'sortOrder', b.sort_order), 'count', x.cnt) order by x.cnt desc, b.name)
      from (select brand_id, count(*) cnt from public.filtered_products(params, 'brand') where brand_id is not null group by brand_id) x
      join public.brands b on b.id = x.brand_id and b.is_visible), '[]'::jsonb),
    'priceRange', (
      select jsonb_build_object('min', coalesce(floor(min(public.effective_price(p))), 0), 'max', coalesce(ceil(max(public.effective_price(p))), 0))
      from public.filtered_products(params, 'price') p),
    'specs', coalesce((
      select jsonb_agg(jsonb_build_object('key', s.key, 'label', s.label, 'values', s.vals))
      from (
        select v.key,
          (select jsonb_build_object('fr', l.label_fr, 'ar', l.label_ar) from public.product_specifications l where l.key = v.key limit 1) as label,
          jsonb_agg(jsonb_build_object('value', v.value, 'count', v.cnt) order by v.value) as vals
        from (
          -- Keys flagged `filterable` in src/lib/spec-templates.ts
          select ps.key, ps.value, count(*) cnt
          from public.product_specifications ps
          join public.filtered_products(params, 'specs') p on p.id = ps.product_id
          where ps.key in ('cpu_generation', 'ram_size', 'ssd', 'gpu', 'screen_size', 'voltage', 'wattage', 'connector', 'capacity', 'interface', 'resolution', 'refresh_rate', 'connectivity')
          group by ps.key, ps.value
        ) v
        group by v.key
        having count(*) > 1
      ) s), '[]'::jsonb)
  )
$$;

-- ───────────── Rate limiting ─────────────
create or replace function public.request_fingerprint() returns text
language plpgsql stable security definer set search_path = public, extensions
as $$
declare
  v_headers json := nullif(current_setting('request.headers', true), '')::json;
  v_ip text := coalesce(v_headers ->> 'cf-connecting-ip', split_part(v_headers ->> 'x-forwarded-for', ',', 1), v_headers ->> 'x-real-ip', 'unknown');
begin
  -- Only a salted hash is stored, never the raw IP address.
  return encode(extensions.digest('ew:' || trim(v_ip), 'sha256'), 'hex');
end $$;

create or replace function public.enforce_rate_limit(p_bucket text, p_max int, p_window interval) returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_fp text := public.request_fingerprint();
begin
  delete from public.rate_limits where created_at < now() - interval '1 day';
  if (select count(*) from public.rate_limits where bucket = p_bucket and fingerprint = v_fp and created_at > now() - p_window) >= p_max then
    raise exception 'rate_limit' using errcode = 'P0001';
  end if;
  insert into public.rate_limits (bucket, fingerprint) values (p_bucket, v_fp);
  return v_fp;
end $$;

create or replace function public.normalize_ma_phone(raw text) returns text
language plpgsql immutable
as $$
declare
  v text := regexp_replace(coalesce(raw, ''), '[\s.\-()]', '', 'g');
begin
  if v ~ '^0[5-7][0-9]{8}$' then return '+212' || substr(v, 2); end if;
  if v ~ '^(\+|00)?212[5-7][0-9]{8}$' then return '+212' || right(v, 9); end if;
  return null;
end $$;

create or replace function public.new_reference(p_prefix text) returns text
language sql volatile set search_path = public, extensions
as $$ select p_prefix || '-' || to_char(now() at time zone 'Africa/Casablanca', 'YYMMDD') || '-' || upper(encode(extensions.gen_random_bytes(3), 'hex')) $$;

-- ───────────── Trusted checkout ─────────────
-- Anonymous visitors cannot write to `orders` directly; they call this function.
-- It ignores any client-provided price and recomputes everything.
create or replace function public.create_order(payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_key uuid;
  v_existing public.orders;
  v_settings jsonb;
  v_name text := trim(payload ->> 'customerName');
  v_phone text := public.normalize_ma_phone(payload ->> 'customerPhone');
  v_method public.delivery_method;
  v_payment public.payment_method_code;
  v_source public.order_source;
  v_zone public.delivery_zones;
  v_address text := nullif(trim(payload ->> 'address'), '');
  v_notes text := nullif(trim(payload ->> 'notes'), '');
  v_locale text := case when payload ->> 'locale' = 'ar' then 'ar' else 'fr' end;
  v_max_qty int;
  v_min_amount numeric;
  v_free_threshold numeric;
  v_item record;
  v_product public.products;
  v_price numeric;
  v_subtotal numeric := 0;
  v_fee numeric;
  v_bad uuid[] := '{}';
  v_order_id uuid;
  v_reference text;
  v_fp text;
  v_lines jsonb := '[]'::jsonb;
  v_count int;
begin
  -- Honeypot: bots fill hidden fields.
  if coalesce(payload ->> 'website', '') <> '' then
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  begin
    v_key := (payload ->> 'idempotencyKey')::uuid;
    v_method := (payload ->> 'deliveryMethod')::public.delivery_method;
    v_payment := (payload ->> 'paymentMethod')::public.payment_method_code;
    v_source := (payload ->> 'source')::public.order_source;
  exception when others then
    raise exception 'invalid' using errcode = 'P0001';
  end;

  -- Idempotency: a retried request returns the original order.
  select * into v_existing from public.orders where idempotency_key = v_key;
  if found then
    return public.order_receipt(v_existing.id);
  end if;

  if v_key is null or v_phone is null or char_length(coalesce(v_name, '')) not between 2 and 80
     or char_length(coalesce(v_address, '')) > 300 or char_length(coalesce(v_notes, '')) > 500 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  v_fp := public.enforce_rate_limit('order', 5, interval '10 minutes');
  if (select count(*) from public.orders where customer_phone = v_phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limit' using errcode = 'P0001';
  end if;

  select data into v_settings from public.site_settings where id = 1;
  v_max_qty := coalesce((v_settings #>> '{commerce,maxQuantityPerItem}')::int, 10);
  v_min_amount := coalesce((v_settings #>> '{commerce,minimumOrderAmount}')::numeric, 0);
  v_free_threshold := nullif(v_settings #>> '{commerce,freeDeliveryThreshold}', '')::numeric;

  if v_method = 'home_delivery' and coalesce((v_settings #>> '{commerce,homeDeliveryEnabled}')::boolean, true) = false then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  if v_method = 'store_pickup' and coalesce((v_settings #>> '{commerce,pickupEnabled}')::boolean, true) = false then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.payment_methods where code = v_payment and is_enabled and v_method = any (delivery_methods)) then
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  if v_method = 'home_delivery' then
    select * into v_zone from public.delivery_zones where id = (payload ->> 'deliveryZoneId')::uuid and is_active;
    if not found or char_length(coalesce(v_address, '')) < 5 then
      raise exception 'invalid' using errcode = 'P0001';
    end if;
  else
    v_address := null;
  end if;

  select count(*) into v_count from jsonb_array_elements(coalesce(payload -> 'items', '[]'::jsonb));
  if v_count = 0 or v_count > 30 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;

  -- Lock products in a stable order to avoid deadlocks, then validate & price.
  for v_item in
    select (e ->> 'productId')::uuid as product_id, sum((e ->> 'quantity')::int) as quantity
    from jsonb_array_elements(payload -> 'items') e
    group by 1 order by 1
  loop
    select * into v_product from public.products where id = v_item.product_id for update;
    v_price := case when found then public.effective_price(v_product) end;
    if not found or v_product.status <> 'published' or v_price is null
       or v_product.availability_mode = 'unavailable'
       or v_item.quantity < 1 or v_item.quantity > least(v_product.stock, v_max_qty) then
      v_bad := v_bad || v_item.product_id;
      continue;
    end if;
    v_subtotal := v_subtotal + v_price * v_item.quantity;
    v_lines := v_lines || jsonb_build_object('product', to_jsonb(v_product), 'quantity', v_item.quantity, 'price', v_price);
  end loop;

  if cardinality(v_bad) > 0 then
    raise exception 'stock:%', array_to_string(v_bad, ',') using errcode = 'P0001';
  end if;
  if v_subtotal < v_min_amount then
    raise exception 'minimum' using errcode = 'P0001';
  end if;

  v_subtotal := round(v_subtotal, 2);
  v_fee := public.compute_delivery_fee(v_method, v_zone, v_subtotal, v_free_threshold);
  v_reference := public.new_reference('EW');

  insert into public.orders (reference, source, customer_name, customer_phone, city, delivery_zone_id, address, notes,
    delivery_method, payment_method, subtotal, delivery_fee, total, locale, idempotency_key, client_fingerprint)
  values (v_reference, v_source, v_name, v_phone,
    case when v_method = 'home_delivery' then v_zone.city_fr else coalesce(v_settings #>> '{general,city}', 'Settat') end,
    v_zone.id, v_address, v_notes, v_method, v_payment, v_subtotal, v_fee, round(v_subtotal + v_fee, 2), v_locale, v_key, v_fp)
  returning id into v_order_id;

  insert into public.order_items (order_id, product_id, product_name_fr, product_name_ar, sku, unit_price, quantity, line_total, image_url)
  select v_order_id, (l -> 'product' ->> 'id')::uuid, l -> 'product' ->> 'name_fr', l -> 'product' ->> 'name_ar', l -> 'product' ->> 'sku',
    (l ->> 'price')::numeric, (l ->> 'quantity')::int, round((l ->> 'price')::numeric * (l ->> 'quantity')::int, 2),
    (select url from public.product_images i where i.product_id = (l -> 'product' ->> 'id')::uuid order by sort_order limit 1)
  from jsonb_array_elements(v_lines) l;

  insert into public.order_status_history (order_id, from_status, to_status) values (v_order_id, null, 'pending');

  return public.order_receipt(v_order_id);
end $$;

create or replace function public.order_receipt(p_order_id uuid) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'orderId', o.id, 'reference', o.reference, 'source', o.source,
    'items', coalesce((select jsonb_agg(jsonb_build_object('name', jsonb_build_object('fr', i.product_name_fr, 'ar', i.product_name_ar), 'quantity', i.quantity, 'unitPrice', i.unit_price, 'lineTotal', i.line_total)) from public.order_items i where i.order_id = o.id), '[]'::jsonb),
    'subtotal', o.subtotal, 'deliveryFee', o.delivery_fee, 'total', o.total,
    'customerName', o.customer_name, 'city', o.city, 'deliveryMethod', o.delivery_method,
    'paymentMethod', o.payment_method, 'createdAt', o.created_at)
  from public.orders o where o.id = p_order_id
$$;

-- ───────────── Trusted service requests ─────────────
create or replace function public.create_service_request(payload jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_key uuid;
  v_existing public.service_requests;
  v_phone text := public.normalize_ma_phone(payload ->> 'customerPhone');
  v_kind public.service_kind;
  v_channel public.order_source;
  v_service uuid;
  v_fp text;
  v_row public.service_requests;
begin
  if coalesce(payload ->> 'website', '') <> '' then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  begin
    v_key := (payload ->> 'idempotencyKey')::uuid;
    v_kind := (payload ->> 'kind')::public.service_kind;
    v_channel := coalesce((payload ->> 'channel')::public.order_source, 'website');
    v_service := nullif(payload ->> 'serviceId', '')::uuid;
  exception when others then
    raise exception 'invalid' using errcode = 'P0001';
  end;

  select * into v_existing from public.service_requests where idempotency_key = v_key;
  if found then
    return jsonb_build_object('id', v_existing.id, 'reference', v_existing.reference);
  end if;
  if v_phone is null then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  if v_service is not null and not exists (select 1 from public.repair_services where id = v_service and is_visible) then
    v_service := null;
  end if;

  v_fp := public.enforce_rate_limit('service', 5, interval '10 minutes');

  insert into public.service_requests (reference, kind, service_id, customer_name, customer_phone, device_type, brand_model,
    description, channel, locale, idempotency_key, client_fingerprint)
  values (public.new_reference('SR'), v_kind, v_service, trim(payload ->> 'customerName'), v_phone,
    trim(payload ->> 'deviceType'), nullif(trim(payload ->> 'brandModel'), ''), trim(payload ->> 'description'),
    v_channel, case when payload ->> 'locale' = 'ar' then 'ar' else 'fr' end, v_key, v_fp)
  returning * into v_row;

  return jsonb_build_object('id', v_row.id, 'reference', v_row.reference);
exception
  when check_violation then raise exception 'invalid' using errcode = 'P0001';
end $$;

-- ───────────── Admin: order status with idempotent stock handling ─────────────
create or replace function public.admin_update_order_status(p_order_id uuid, p_status public.order_status, p_note text default null)
returns void
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_order public.orders;
  v_item record;
  v_allowed public.order_status[];
  v_holding public.order_status[] := array['confirmed', 'preparing', 'shipped', 'out_for_delivery', 'delivered']::public.order_status[];
  v_action text;
  v_stock int;
begin
  perform public.assert_staff();

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;

  -- Mirrors src/lib/order-status.ts → ORDER_TRANSITIONS
  v_allowed := case v_order.status
    when 'pending' then array['confirmed', 'cancelled']
    when 'confirmed' then array['preparing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled']
    when 'preparing' then array['shipped', 'out_for_delivery', 'delivered', 'cancelled']
    when 'shipped' then array['out_for_delivery', 'delivered', 'returned', 'cancelled']
    when 'out_for_delivery' then array['delivered', 'returned', 'cancelled']
    when 'delivered' then array['returned']
    when 'cancelled' then array['pending']
    else array[]::text[] end::public.order_status[];
  if not p_status = any (v_allowed) then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;

  v_action := case
    when not v_order.stock_deducted and p_status = any (v_holding) then 'deduct'
    when v_order.stock_deducted and p_status in ('cancelled', 'returned') then 'restore'
  end;

  if v_action is not null then
    for v_item in select product_id, quantity from public.order_items where order_id = p_order_id and product_id is not null order by product_id loop
      select stock into v_stock from public.products where id = v_item.product_id for update;
      if v_action = 'deduct' then
        if v_stock is null or v_stock < v_item.quantity then
          raise exception 'insufficient_stock' using errcode = 'P0001';
        end if;
        update public.products set stock = stock - v_item.quantity, sales_count = sales_count + v_item.quantity where id = v_item.product_id;
      else
        update public.products set stock = stock + v_item.quantity, sales_count = greatest(0, sales_count - v_item.quantity) where id = v_item.product_id;
      end if;
      insert into public.inventory_movements (product_id, delta, reason, order_id, note, created_by)
      values (v_item.product_id, case when v_action = 'deduct' then -v_item.quantity else v_item.quantity end,
        case when v_action = 'deduct' then 'order' when p_status = 'returned' then 'return' else 'order_cancelled' end,
        p_order_id, v_order.reference, auth.uid());
    end loop;
  end if;

  update public.orders set status = p_status,
    stock_deducted = case v_action when 'deduct' then true when 'restore' then false else stock_deducted end
  where id = p_order_id;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by, changed_by_email)
  values (p_order_id, v_order.status, p_status, nullif(trim(p_note), ''), auth.uid(), auth.jwt() ->> 'email');
end $$;

create or replace function public.admin_adjust_stock(p_product_id uuid, p_delta int, p_note text default null)
returns void
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_stock int;
begin
  perform public.assert_staff();
  if p_delta = 0 then return; end if;
  select stock into v_stock from public.products where id = p_product_id for update;
  if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
  if v_stock + p_delta < 0 then raise exception 'negative_stock' using errcode = 'P0001'; end if;
  update public.products set stock = stock + p_delta where id = p_product_id;
  insert into public.inventory_movements (product_id, delta, reason, note, created_by)
  values (p_product_id, p_delta, 'manual', nullif(trim(p_note), ''), auth.uid());
end $$;

-- Atomic product save (product + cost + images + specifications).
create or replace function public.admin_save_product(payload jsonb) returns uuid
language plpgsql volatile security definer set search_path = public
as $$
declare
  v_id uuid := nullif(payload ->> 'id', '')::uuid;
  v_old_stock int;
  v_new_stock int := coalesce((payload ->> 'stock')::int, 0);
begin
  perform public.assert_staff();

  if v_id is not null then
    select stock into v_old_stock from public.products where id = v_id for update;
    if not found then raise exception 'not_found' using errcode = 'P0002'; end if;
    update public.products set
      slug = payload ->> 'slug', sku = payload ->> 'sku',
      brand_id = nullif(payload ->> 'brandId', '')::uuid, category_id = (payload ->> 'categoryId')::uuid,
      name_fr = payload #>> '{name,fr}', name_ar = nullif(payload #>> '{name,ar}', ''),
      short_description_fr = nullif(payload #>> '{shortDescription,fr}', ''), short_description_ar = nullif(payload #>> '{shortDescription,ar}', ''),
      description_fr = nullif(payload #>> '{description,fr}', ''), description_ar = nullif(payload #>> '{description,ar}', ''),
      price = (payload ->> 'price')::numeric, price_on_request = coalesce((payload ->> 'priceOnRequest')::boolean, false),
      promo_price = (payload ->> 'promoPrice')::numeric,
      promo_starts_at = (payload ->> 'promoStartsAt')::timestamptz, promo_ends_at = (payload ->> 'promoEndsAt')::timestamptz,
      stock = v_new_stock, low_stock_threshold = coalesce((payload ->> 'lowStockThreshold')::int, 3),
      availability_mode = (payload ->> 'availabilityMode')::public.availability_mode,
      condition = (payload ->> 'condition')::public.product_condition,
      warranty_fr = nullif(payload #>> '{warranty,fr}', ''), warranty_ar = nullif(payload #>> '{warranty,ar}', ''),
      is_featured = coalesce((payload ->> 'isFeatured')::boolean, false), is_new_arrival = coalesce((payload ->> 'isNewArrival')::boolean, false),
      status = (payload ->> 'status')::public.product_status,
      seo_title_fr = nullif(payload #>> '{seoTitle,fr}', ''), seo_title_ar = nullif(payload #>> '{seoTitle,ar}', ''),
      seo_description_fr = nullif(payload #>> '{seoDescription,fr}', ''), seo_description_ar = nullif(payload #>> '{seoDescription,ar}', '')
    where id = v_id;
    if v_old_stock <> v_new_stock then
      insert into public.inventory_movements (product_id, delta, reason, note, created_by)
      values (v_id, v_new_stock - v_old_stock, 'manual', 'Fiche produit', auth.uid());
    end if;
  else
    insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar,
      description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold,
      availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, seo_title_fr, seo_title_ar,
      seo_description_fr, seo_description_ar)
    values (payload ->> 'slug', payload ->> 'sku', nullif(payload ->> 'brandId', '')::uuid, (payload ->> 'categoryId')::uuid,
      payload #>> '{name,fr}', nullif(payload #>> '{name,ar}', ''),
      nullif(payload #>> '{shortDescription,fr}', ''), nullif(payload #>> '{shortDescription,ar}', ''),
      nullif(payload #>> '{description,fr}', ''), nullif(payload #>> '{description,ar}', ''),
      (payload ->> 'price')::numeric, coalesce((payload ->> 'priceOnRequest')::boolean, false), (payload ->> 'promoPrice')::numeric,
      (payload ->> 'promoStartsAt')::timestamptz, (payload ->> 'promoEndsAt')::timestamptz,
      v_new_stock, coalesce((payload ->> 'lowStockThreshold')::int, 3),
      (payload ->> 'availabilityMode')::public.availability_mode, (payload ->> 'condition')::public.product_condition,
      nullif(payload #>> '{warranty,fr}', ''), nullif(payload #>> '{warranty,ar}', ''),
      coalesce((payload ->> 'isFeatured')::boolean, false), coalesce((payload ->> 'isNewArrival')::boolean, false),
      (payload ->> 'status')::public.product_status,
      nullif(payload #>> '{seoTitle,fr}', ''), nullif(payload #>> '{seoTitle,ar}', ''),
      nullif(payload #>> '{seoDescription,fr}', ''), nullif(payload #>> '{seoDescription,ar}', ''))
    returning id into v_id;
    if v_new_stock > 0 then
      insert into public.inventory_movements (product_id, delta, reason, created_by) values (v_id, v_new_stock, 'initial', auth.uid());
    end if;
  end if;

  insert into public.product_costs (product_id, purchase_cost, updated_at)
  values (v_id, (payload ->> 'purchaseCost')::numeric, now())
  on conflict (product_id) do update set purchase_cost = excluded.purchase_cost, updated_at = now();

  delete from public.product_images where product_id = v_id;
  insert into public.product_images (product_id, url, alt_fr, alt_ar, sort_order)
  select v_id, i ->> 'url', nullif(i #>> '{alt,fr}', ''), nullif(i #>> '{alt,ar}', ''), ord::int
  from jsonb_array_elements(coalesce(payload -> 'images', '[]'::jsonb)) with ordinality as t(i, ord);

  delete from public.product_specifications where product_id = v_id;
  insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
  select v_id, s ->> 'key', s #>> '{label,fr}', nullif(s #>> '{label,ar}', ''), trim(s ->> 'value'), ord::int
  from jsonb_array_elements(coalesce(payload -> 'specs', '[]'::jsonb)) with ordinality as t(s, ord)
  where trim(coalesce(s ->> 'value', '')) <> '';

  -- Refresh the search document now that specifications exist.
  update public.products set updated_at = now() where id = v_id;
  return v_id;
end $$;

create or replace function public.admin_dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.assert_staff();
  return jsonb_build_object(
    'totalProducts', (select count(*) from public.products where status <> 'archived'),
    'inStock', (select count(*) from public.products where status <> 'archived' and stock > low_stock_threshold),
    'outOfStock', (select count(*) from public.products where status <> 'archived' and stock <= 0),
    'lowStock', (select count(*) from public.products where status <> 'archived' and stock > 0 and stock <= low_stock_threshold),
    'newOrders', (select count(*) from public.orders where created_at > now() - interval '24 hours'),
    'pendingOrders', (select count(*) from public.orders where status = 'pending'),
    'completedOrders', (select count(*) from public.orders where status = 'delivered'),
    'cancelledOrders', (select count(*) from public.orders where status = 'cancelled'),
    'revenue', (select coalesce(sum(total), 0) from public.orders where status = 'delivered'),
    'openServiceRequests', (select count(*) from public.service_requests where status not in ('completed', 'cancelled')),
    'salesByDay', (
      select jsonb_agg(jsonb_build_object('date', to_char(d, 'YYYY-MM-DD'), 'revenue', coalesce(x.revenue, 0), 'orders', coalesce(x.orders, 0)) order by d)
      from generate_series((now() at time zone 'Africa/Casablanca')::date - 29, (now() at time zone 'Africa/Casablanca')::date, interval '1 day') d
      left join (
        select (created_at at time zone 'Africa/Casablanca')::date as day, sum(total) revenue, count(*) orders
        from public.orders where status = 'delivered' and created_at > now() - interval '31 days' group by 1
      ) x on x.day = d::date),
    'ordersByStatus', (
      select jsonb_agg(jsonb_build_object('status', s, 'count', (select count(*) from public.orders o where o.status = s)))
      from unnest(enum_range(null::public.order_status)) s),
    'recentActivity', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id::text, 'actorEmail', a.actor_email, 'action', a.action, 'entity', a.entity, 'entityId', a.entity_id, 'details', a.details, 'createdAt', a.created_at) order by a.created_at desc)
      from (select * from public.audit_logs order by created_at desc limit 8) a), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_list_users() returns table (id uuid, email text, full_name text, role public.app_role, created_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_super_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select p.id, p.email, p.full_name, r.role, p.created_at
    from public.profiles p left join public.user_roles r on r.user_id = p.id order by p.created_at;
end $$;

create or replace function public.admin_set_role(p_user_id uuid, p_role public.app_role) returns void
language plpgsql volatile security definer set search_path = public
as $$
begin
  if not public.is_super_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user_id = auth.uid() and p_role is distinct from 'super_admin' then
    raise exception 'cannot_demote_self' using errcode = 'P0001';
  end if;
  if p_role is null then
    delete from public.user_roles where user_id = p_user_id;
  else
    insert into public.user_roles (user_id, role, created_by) values (p_user_id, p_role, auth.uid())
    on conflict (user_id) do update set role = excluded.role;
  end if;
end $$;

-- ───────────── Automatic audit trail ─────────────
-- Records who changed what. Customer personal data is never copied into the log.
create or replace function public.audit_trigger() returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
  v_details jsonb := null;
begin
  if tg_op = 'UPDATE' then
    select jsonb_build_object('changed', coalesce(jsonb_agg(k), '[]'::jsonb)) into v_details
    from jsonb_object_keys(to_jsonb(new)) k
    where to_jsonb(new) -> k is distinct from to_jsonb(old) -> k and k not in ('updated_at', 'search_document');
    if tg_table_name in ('orders', 'service_requests') and to_jsonb(new) ->> 'status' is distinct from to_jsonb(old) ->> 'status' then
      v_details := v_details || jsonb_build_object('status', to_jsonb(new) ->> 'status');
    end if;
  end if;
  if tg_table_name in ('orders', 'service_requests') then
    v_details := coalesce(v_details, '{}'::jsonb) || jsonb_build_object('reference', v_row ->> 'reference');
  end if;

  insert into public.audit_logs (actor_id, actor_email, action, entity, entity_id, details)
  values (auth.uid(), auth.jwt() ->> 'email', lower(tg_op), tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'slug', v_row ->> 'key', v_row ->> 'code', v_row ->> 'user_id', v_row ->> 'product_id'), v_details);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['products', 'product_costs', 'categories', 'brands', 'banners', 'homepage_sections', 'site_settings',
    'content_pages', 'delivery_zones', 'payment_methods', 'repair_services', 'user_roles', 'media_assets'] loop
    execute format('create trigger %I_audit after insert or update or delete on public.%I for each row execute function public.audit_trigger()', t, t);
  end loop;
  -- Orders & requests: only staff updates are audited (anonymous creation is not an admin action).
  execute 'create trigger orders_audit after update on public.orders for each row execute function public.audit_trigger()';
  execute 'create trigger service_requests_audit after update on public.service_requests for each row execute function public.audit_trigger()';
end $$;
