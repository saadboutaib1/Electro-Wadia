-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRO WADIA — 0003 · Row Level Security & privileges
--
-- Principles
--  • Public (anon) users read only published / visible / explicitly public data.
--  • Public users NEVER write tables directly: checkout and service requests go
--    through `create_order` / `create_service_request` (security definer).
--  • Staff manage the catalog, orders, service requests, banners and media.
--  • Super Admins additionally manage settings, delivery, payment, pages,
--    homepage layout, the service catalog, users/roles and read the audit log.
-- ═══════════════════════════════════════════════════════════════════════

-- Enable RLS everywhere (default deny).
do $$
declare t text;
begin
  foreach t in array array['profiles', 'user_roles', 'categories', 'brands', 'products', 'product_costs', 'product_images',
    'product_specifications', 'delivery_zones', 'payment_methods', 'orders', 'order_items', 'order_status_history',
    'inventory_movements', 'repair_services', 'service_requests', 'banners', 'homepage_sections', 'site_settings',
    'content_pages', 'media_assets', 'audit_logs', 'rate_limits'] loop
    -- (Not FORCE: the trusted security-definer functions run as the table owner.)
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ───────────── Identity ─────────────
create policy profiles_self_read on public.profiles for select to authenticated using (id = auth.uid() or public.is_super_admin());
create policy profiles_self_update on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy user_roles_self_read on public.user_roles for select to authenticated using (user_id = auth.uid() or public.is_super_admin());
-- Role changes go through admin_set_role() only (no direct write policy).

-- ───────────── Catalog ─────────────
create policy categories_public_read on public.categories for select using (is_visible and not is_archived);
create policy categories_staff_read on public.categories for select to authenticated using (public.is_staff());
create policy categories_staff_write on public.categories for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy brands_public_read on public.brands for select using (is_visible);
create policy brands_staff_read on public.brands for select to authenticated using (public.is_staff());
create policy brands_staff_write on public.brands for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy products_public_read on public.products for select using (status = 'published');
create policy products_staff_read on public.products for select to authenticated using (public.is_staff());
create policy products_staff_write on public.products for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Purchase costs: staff only, never public.
create policy product_costs_staff on public.product_costs for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy product_images_public_read on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy product_images_staff on public.product_images for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy product_specs_public_read on public.product_specifications for select
  using (exists (select 1 from public.products p where p.id = product_id and p.status = 'published'));
create policy product_specs_staff on public.product_specifications for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- Products, images, specs and costs are created/edited through admin_save_product()
-- (atomic + inventory movements). Direct writes are limited to quick status and
-- promotion edits; stock changes must go through admin_adjust_stock().
revoke insert, update, delete on public.products from authenticated;
grant update (status, price, promo_price, promo_starts_at, promo_ends_at, is_featured, is_new_arrival) on public.products to authenticated;
revoke insert, update, delete on public.product_images, public.product_specifications, public.product_costs from authenticated;

-- ───────────── Commerce configuration ─────────────
create policy delivery_zones_public_read on public.delivery_zones for select using (is_active);
create policy delivery_zones_staff_read on public.delivery_zones for select to authenticated using (public.is_staff());
create policy delivery_zones_admin_write on public.delivery_zones for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create policy payment_methods_public_read on public.payment_methods for select using (is_enabled);
create policy payment_methods_staff_read on public.payment_methods for select to authenticated using (public.is_staff());
create policy payment_methods_admin_write on public.payment_methods for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- ───────────── Orders (private) ─────────────
-- No insert policy: orders are created only by create_order().
-- No delete policy: orders are cancelled, never deleted (keeps history).
create policy orders_staff_read on public.orders for select to authenticated using (public.is_staff());
create policy orders_staff_update on public.orders for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy order_items_staff_read on public.order_items for select to authenticated using (public.is_staff());
create policy order_history_staff_read on public.order_status_history for select to authenticated using (public.is_staff());
create policy inventory_staff_read on public.inventory_movements for select to authenticated using (public.is_staff());

-- Status & stock must change through admin_update_order_status() — prevent
-- staff from flipping these columns with a raw UPDATE.
revoke update on public.orders from authenticated;
grant update (internal_notes) on public.orders to authenticated;

-- ───────────── Services ─────────────
create policy services_public_read on public.repair_services for select using (is_visible);
create policy services_staff_read on public.repair_services for select to authenticated using (public.is_staff());
create policy services_admin_write on public.repair_services for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create policy service_requests_staff_read on public.service_requests for select to authenticated using (public.is_staff());
create policy service_requests_staff_update on public.service_requests for update to authenticated using (public.is_staff()) with check (public.is_staff());
revoke update on public.service_requests from authenticated;
grant update (status, internal_notes) on public.service_requests to authenticated;

-- ───────────── Content ─────────────
create policy banners_public_read on public.banners for select
  using (is_visible and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
create policy banners_staff_read on public.banners for select to authenticated using (public.is_staff());
create policy banners_staff_write on public.banners for all to authenticated using (public.is_staff()) with check (public.is_staff());

create policy homepage_public_read on public.homepage_sections for select using (is_visible);
create policy homepage_staff_read on public.homepage_sections for select to authenticated using (public.is_staff());
create policy homepage_admin_write on public.homepage_sections for all to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

-- Settings contain only public business information (no secrets).
create policy settings_public_read on public.site_settings for select using (true);
create policy settings_admin_write on public.site_settings for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create policy pages_public_read on public.content_pages for select using (true);
create policy pages_admin_write on public.content_pages for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

create policy media_staff on public.media_assets for all to authenticated using (public.is_staff()) with check (public.is_staff());

-- ───────────── Audit & rate limits ─────────────
create policy audit_admin_read on public.audit_logs for select to authenticated using (public.is_super_admin());
-- rate_limits: no policy at all → inaccessible except through security definer functions.

-- ───────────── Function privileges ─────────────
-- Supabase grants EXECUTE on public functions to anon/authenticated by default.
-- Revoke everything, then grant only what each role needs.
revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.search_products(jsonb) to anon, authenticated;
grant execute on function public.catalog_facets(jsonb) to anon, authenticated;
grant execute on function public.filtered_products(jsonb, text) to anon, authenticated;
grant execute on function public.product_json(public.products) to anon, authenticated;
grant execute on function public.effective_price(public.products) to anon, authenticated;
grant execute on function public.normalize_search(text) to anon, authenticated;
grant execute on function public.f_unaccent(text) to anon, authenticated;
grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.create_service_request(jsonb) to anon, authenticated;

-- Used inside RLS policies.
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.current_app_role() to authenticated;

-- Admin RPCs (each one re-checks the caller's role internally).
grant execute on function public.admin_update_order_status(uuid, public.order_status, text) to authenticated;
grant execute on function public.admin_adjust_stock(uuid, int, text) to authenticated;
grant execute on function public.admin_save_product(jsonb) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, public.app_role) to authenticated;

-- Keep future functions private by default.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- Defense in depth: anonymous visitors can never write any table directly.
revoke insert, update, delete, truncate on all tables in schema public from anon;
alter default privileges in schema public revoke insert, update, delete, truncate on tables from anon;
