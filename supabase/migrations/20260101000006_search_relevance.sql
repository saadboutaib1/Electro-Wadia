-- Preserve existing search documents and permissions. Normalize storage units only
-- when matching capacity tokens and rank results before applying pagination.
create or replace function public.catalog_search_units(input text) returns text
language sql immutable parallel safe strict set search_path = public
as $$
  select regexp_replace(input, '\m([0-9]+)\s*([kmgt])[bo]\M', '\1\2b', 'g')
$$;

revoke execute on function public.catalog_search_units(text) from public;
grant execute on function public.catalog_search_units(text) to anon, authenticated, service_role;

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
    v_words := regexp_split_to_array(public.catalog_search_units(public.normalize_search(left(v_search, 100))), '\s+');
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
      select 1 from unnest(v_words) w
      where w <> '' and position(w in (case when w ~ '^[0-9]+[kmgt]b$'
        then public.catalog_search_units(p.search_document) else p.search_document end)) = 0));
end $$;

create or replace function public.search_products(params jsonb) returns jsonb
language plpgsql stable security invoker set search_path = public
as $$
declare
  v_search text := nullif(trim(public.normalize_search(left(params ->> 'search', 100))), '');
  v_sort text := coalesce(params ->> 'sort', case when v_search is null then 'newest' else 'relevance' end);
  v_words text[] := regexp_split_to_array(public.catalog_search_units(v_search), '\s+');
  v_page int := greatest(1, coalesce((params ->> 'page')::int, 1));
  v_size int := least(60, greatest(1, coalesce((params ->> 'pageSize')::int, 24)));
  v_total int;
  v_items jsonb;
begin
  select count(*) into v_total from public.filtered_products(params);

  select coalesce(jsonb_agg(public.product_json(x.prod) order by x.rn), '[]'::jsonb) into v_items
  from (
    select p as prod, row_number() over (order by
      case when v_sort = 'relevance' and v_search is not null then
        case
          when trim(public.normalize_search(p.sku)) = v_search then 3
          when not exists (select 1 from unnest(v_words) w
            where position(w in public.catalog_search_units(public.normalize_search(concat_ws(' ', p.name_fr, p.name_ar)))) = 0) then 2
          when b.name is not null and not exists (select 1 from unnest(v_words) w
            where position(w in public.catalog_search_units(public.normalize_search(b.name))) = 0) then 1
          else 0
        end
      end desc,
      case when v_sort = 'relevance' and v_search is not null then p.sales_count end desc,
      case when v_sort = 'price_asc' then public.effective_price(p) end asc nulls last,
      case when v_sort = 'price_desc' then public.effective_price(p) end desc nulls last,
      case when v_sort = 'popular' then p.sales_count end desc,
      case when v_sort = 'popular' then p.is_featured::int end desc,
      case when v_sort = 'name' then p.name_fr end asc,
      p.created_at desc, p.id asc) as rn
    from public.filtered_products(params) p
    left join public.brands b on v_sort = 'relevance' and b.id = p.brand_id
    order by rn
    limit v_size offset (v_page - 1) * v_size
  ) x;

  return jsonb_build_object('items', v_items, 'total', v_total, 'page', v_page, 'pageSize', v_size,
    'pageCount', greatest(1, ceil(v_total::numeric / v_size)::int));
end $$;
