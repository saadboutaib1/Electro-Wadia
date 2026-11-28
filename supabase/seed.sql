-- ═══════════════════════════════════════════════════════════════════════
-- ⚠️  DEMO / DEVELOPMENT SEED — ENTIRELY FICTIONAL (GENERATED)
-- Brands, products, prices, stock and delivery fees below are INVENTED.
-- Every row is flagged is_demo = true. NEVER run this on the production database.
-- Applied automatically by `supabase db reset` on a LOCAL Supabase stack only.
-- Remove later with:  delete from public.products where is_demo; delete from public.delivery_zones where is_demo;
-- ═══════════════════════════════════════════════════════════════════════

insert into public.brands (slug, name, is_visible, sort_order) values ('orbix', 'Orbix', true, 10) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('zentro', 'Zentro', true, 20) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('arcwave', 'Arcwave', true, 30) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('voltara', 'Voltara', true, 40) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('kestrel', 'Kestrel', true, 50) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('lumina', 'Lumina', true, 60) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('sentrix', 'Sentrix', true, 70) on conflict (slug) do nothing;
insert into public.brands (slug, name, is_visible, sort_order) values ('nexo-gear', 'Nexo Gear', true, 80) on conflict (slug) do nothing;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('orbix-probook-15-i5', 'DEMO-1007', (select id from public.brands where slug = 'orbix'), (select id from public.categories where slug = 'pc-portables'), 'Orbix ProBook 15 — Core i5 12e gén.', 'أوربكس بروبوك 15 — كور i5 الجيل 12', 'PC portable polyvalent 15,6" pour le travail et les études.', 'حاسوب محمول متعدد الاستعمالات 15.6 بوصة للعمل والدراسة.', 'PC portable polyvalent 15,6" pour le travail et les études.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب محمول متعدد الاستعمالات 15.6 بوصة للعمل والدراسة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 6990, false, 6490, now() - interval '10 days', now() + interval '20 days', 8, 3, 'auto', 'new', 'Garantie de démonstration (fictive)', 'ضمان تجريبي (وهمي)', true, false, 'published', 14, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:laptop', 'Orbix ProBook 15 — Core i5 12e gén.', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 5452 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i5-1235U', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '12e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '8 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '512 Go NVMe', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'Intel Iris Xe', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '15,6"', 6), ('resolution', 'Résolution', 'الدقة', '1920 × 1080 (Full HD)', 7), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '60 Hz', 8), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Pro', 9), ('connectivity', 'Connectivité', 'الاتصال', 'Wi-Fi 6, Bluetooth 5.2, USB-C', 10)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('orbix-probook-14-i7', 'DEMO-1014', (select id from public.brands where slug = 'orbix'), (select id from public.categories where slug = 'pc-portables'), 'Orbix ProBook 14 — Core i7 13e gén.', 'أوربكس بروبوك 14 — كور i7 الجيل 13', 'Ultraportable 14" performant, léger et endurant.', 'حاسوب خفيف 14 بوصة بأداء عالٍ وبطارية طويلة.', 'Ultraportable 14" performant, léger et endurant.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب خفيف 14 بوصة بأداء عالٍ وبطارية طويلة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 9490, false, null, null, null, 4, 3, 'auto', 'new', 'Garantie de démonstration (fictive)', 'ضمان تجريبي (وهمي)', true, true, 'published', 6, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:laptop', 'Orbix ProBook 14 — Core i7 13e gén.', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 7402 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i7-1355U', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '13e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '16 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR5', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '1 To NVMe', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'Intel Iris Xe', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '14"', 6), ('resolution', 'Résolution', 'الدقة', '1920 × 1200 (WUXGA)', 7), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '60 Hz', 8), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Pro', 9), ('battery', 'État de la batterie', 'حالة البطارية', 'Neuve', 10), ('connectivity', 'Connectivité', 'الاتصال', 'Wi-Fi 6E, Thunderbolt 4', 11)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('zentro-elitebook-840-reconditionne', 'DEMO-1021', (select id from public.brands where slug = 'zentro'), (select id from public.categories where slug = 'pc-portables'), 'Zentro EliteBook 840 — Reconditionné', 'زينترو إليت بوك 840 — مجدَّد', 'PC professionnel reconditionné, idéal pour la bureautique.', 'حاسوب مهني مجدَّد، مثالي للأعمال المكتبية.', 'PC professionnel reconditionné, idéal pour la bureautique.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب مهني مجدَّد، مثالي للأعمال المكتبية.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 4290, false, 3890, now() - interval '10 days', now() + interval '20 days', 6, 3, 'auto', 'refurbished', null, null, false, false, 'published', 22, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:laptop', 'Zentro EliteBook 840 — Reconditionné', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 3346 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i5-8350U', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '8e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '8 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '256 Go', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'Intel UHD 620', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '14"', 6), ('resolution', 'Résolution', 'الدقة', '1920 × 1080 (Full HD)', 7), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 10 Pro', 8), ('battery', 'État de la batterie', 'حالة البطارية', 'Bon état', 9)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('zentro-thinkline-e15-occasion', 'DEMO-1028', (select id from public.brands where slug = 'zentro'), (select id from public.categories where slug = 'pc-portables'), 'Zentro ThinkLine E15 — Occasion', 'زينترو ثينك لاين E15 — مستعمل', 'PC portable d’occasion contrôlé, bon rapport qualité-prix.', 'حاسوب محمول مستعمل ومفحوص، بثمن مناسب.', 'PC portable d’occasion contrôlé, bon rapport qualité-prix.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب محمول مستعمل ومفحوص، بثمن مناسب.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 3190, false, null, null, null, 2, 3, 'auto', 'used', null, null, false, false, 'published', 9, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:laptop', 'Zentro ThinkLine E15 — Occasion', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 2488 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i5-7200U', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '7e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '8 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '256 Go', 4), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '15,6"', 5), ('resolution', 'Résolution', 'الدقة', '1366 × 768 (HD)', 6), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 10 Pro', 7), ('battery', 'État de la batterie', 'حالة البطارية', 'État moyen', 8)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('lumina-air-13', 'DEMO-1035', (select id from public.brands where slug = 'lumina'), (select id from public.categories where slug = 'pc-portables'), 'Lumina Air 13 — Ryzen 5', 'لومينا إير 13 — رايزن 5', 'Compact et élégant, parfait pour les étudiants.', 'صغير وأنيق، مثالي للطلبة.', 'Compact et élégant, parfait pour les étudiants.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'صغير وأنيق، مثالي للطلبة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 5790, false, null, null, null, 0, 3, 'on_order', 'new', null, null, false, true, 'published', 0, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:laptop', 'Lumina Air 13 — Ryzen 5', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 4516 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'AMD Ryzen 5 7530U', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', 'Ryzen 7000', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '16 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '512 Go NVMe', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'AMD Radeon', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '13,3"', 6), ('resolution', 'Résolution', 'الدقة', '1920 × 1080 (Full HD)', 7), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Famille', 8)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('arcwave-raptor-rtx4060', 'DEMO-1042', (select id from public.brands where slug = 'arcwave'), (select id from public.categories where slug = 'pc-gaming'), 'Arcwave Raptor 16 — RTX 4060', 'أركويف رابتور 16 — RTX 4060', 'PC portable gaming 16" 165 Hz pour jouer en haute qualité.', 'حاسوب ألعاب محمول 16 بوصة 165 هرتز للعب بجودة عالية.', 'PC portable gaming 16" 165 Hz pour jouer en haute qualité.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب ألعاب محمول 16 بوصة 165 هرتز للعب بجودة عالية.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 14990, false, 13990, now() - interval '10 days', now() + interval '20 days', 3, 3, 'auto', 'new', 'Garantie de démonstration (fictive)', 'ضمان تجريبي (وهمي)', true, false, 'published', 5, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:gaming', 'Arcwave Raptor 16 — RTX 4060', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 11692 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i7-13650HX', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '13e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '16 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR5', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '1 To NVMe', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'NVIDIA GeForce RTX 4060 8 Go', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '16"', 6), ('resolution', 'Résolution', 'الدقة', '2560 × 1600 (QHD+)', 7), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '165 Hz', 8), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Famille', 9)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('arcwave-titan-tour-rtx4070', 'DEMO-1049', (select id from public.brands where slug = 'arcwave'), (select id from public.categories where slug = 'pc-gaming'), 'Arcwave Titan — Tour gaming RTX 4070', 'أركويف تيتان — برج ألعاب RTX 4070', 'Tour gaming puissante, refroidissement liquide et éclairage RGB.', 'برج ألعاب قوي بتبريد سائل وإضاءة RGB.', 'Tour gaming puissante, refroidissement liquide et éclairage RGB.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'برج ألعاب قوي بتبريد سائل وإضاءة RGB.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 19990, false, null, null, null, 2, 3, 'auto', 'new', null, null, true, true, 'published', 2, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:desktop', 'Arcwave Titan — Tour gaming RTX 4070', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 15592 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'AMD Ryzen 7 7800X3D', 0), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '32 Go', 1), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR5', 2), ('ssd', 'Stockage SSD', 'تخزين SSD', '2 To NVMe', 3), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'NVIDIA GeForce RTX 4070 12 Go', 4), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Famille', 5)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('arcwave-nova-rtx3050', 'DEMO-1056', (select id from public.brands where slug = 'arcwave'), (select id from public.categories where slug = 'pc-gaming'), 'Arcwave Nova 15 — RTX 3050', 'أركويف نوفا 15 — RTX 3050', 'Entrée de gamme gaming, 144 Hz.', 'حاسوب ألعاب للمبتدئين بشاشة 144 هرتز.', 'Entrée de gamme gaming, 144 Hz.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب ألعاب للمبتدئين بشاشة 144 هرتز.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 9990, false, null, null, null, 5, 3, 'auto', 'new', null, null, false, false, 'published', 11, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:gaming', 'Arcwave Nova 15 — RTX 3050', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 7792 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i5-12450H', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '12e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '16 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '512 Go NVMe', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'NVIDIA GeForce RTX 3050 4 Go', 5), ('screen_size', 'Taille de l''écran', 'حجم الشاشة', '15,6"', 6), ('resolution', 'Résolution', 'الدقة', '1920 × 1080 (Full HD)', 7), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '144 Hz', 8), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Famille', 9)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('kestrel-office-mini', 'DEMO-1063', (select id from public.brands where slug = 'kestrel'), (select id from public.categories where slug = 'pc-de-bureau'), 'Kestrel Office Mini PC — Core i3', 'كيستريل أوفيس ميني — كور i3', 'Mini PC compact et silencieux pour le bureau.', 'حاسوب صغير وهادئ للمكتب.', 'Mini PC compact et silencieux pour le bureau.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حاسوب صغير وهادئ للمكتب.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 3490, false, null, null, null, 7, 3, 'auto', 'new', null, null, false, false, 'published', 8, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:desktop', 'Kestrel Office Mini PC — Core i3', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 2722 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i3-12100', 0), ('cpu_generation', 'Génération du processeur', 'جيل المعالج', '12e génération', 1), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '8 Go', 2), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR4', 3), ('ssd', 'Stockage SSD', 'تخزين SSD', '256 Go', 4), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Pro', 5)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('kestrel-workstation-i7', 'DEMO-1070', (select id from public.brands where slug = 'kestrel'), (select id from public.categories where slug = 'pc-de-bureau'), 'Kestrel Workstation — Core i7', 'كيستريل ووركستيشن — كور i7', 'Station de travail configurable selon vos besoins — prix sur demande.', 'محطة عمل قابلة للتخصيص حسب حاجتك — السعر عند الطلب.', 'Station de travail configurable selon vos besoins — prix sur demande.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'محطة عمل قابلة للتخصيص حسب حاجتك — السعر عند الطلب.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', null, true, null, null, null, 1, 3, 'auto', 'new', null, null, false, false, 'published', 0, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:desktop', 'Kestrel Workstation — Core i7', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, null from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('cpu', 'Processeur', 'المعالج', 'Intel Core i7-14700', 0), ('ram_size', 'Capacité RAM', 'سعة الذاكرة RAM', '32 Go', 1), ('ram_type', 'Type de RAM', 'نوع الذاكرة RAM', 'DDR5', 2), ('ssd', 'Stockage SSD', 'تخزين SSD', '1 To NVMe', 3), ('hdd', 'Stockage HDD', 'تخزين HDD', '2 To', 4), ('gpu', 'Carte graphique', 'بطاقة الرسومات', 'NVIDIA RTX A2000', 5), ('os', 'Système d''exploitation', 'نظام التشغيل', 'Windows 11 Pro', 6)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('voltara-x7-processeur', 'DEMO-1077', (select id from public.brands where slug = 'voltara'), (select id from public.categories where slug = 'processeurs'), 'Processeur Voltara X7 8 cœurs', 'معالج فولتارا X7 بـ 8 أنوية', 'Processeur 8 cœurs / 16 threads pour gaming et création.', 'معالج 8 أنوية / 16 خيطاً للألعاب والإبداع.', 'Processeur 8 cœurs / 16 threads pour gaming et création.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'معالج 8 أنوية / 16 خيطاً للألعاب والإبداع.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 2890, false, null, null, null, 6, 3, 'auto', 'new', null, null, false, false, 'published', 4, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:cpu', 'Processeur Voltara X7 8 cœurs', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 2254 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'X7-8800', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'Socket AM5', 1), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '4,2 – 5,0 GHz', 2)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('arcwave-rtx-4060-ti', 'DEMO-1084', (select id from public.brands where slug = 'arcwave'), (select id from public.categories where slug = 'cartes-graphiques'), 'Carte graphique Arcwave RTX 4060 Ti 8 Go', 'بطاقة رسومات أركويف RTX 4060 Ti 8 جيجا', 'Carte graphique double ventilateur, ray tracing et DLSS.', 'بطاقة رسومات بمروحتين، تتبع الأشعة و DLSS.', 'Carte graphique double ventilateur, ray tracing et DLSS.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'بطاقة رسومات بمروحتين، تتبع الأشعة و DLSS.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 5490, false, 4990, now() - interval '10 days', now() + interval '20 days', 3, 3, 'auto', 'new', null, null, true, false, 'published', 3, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:gpu', 'Carte graphique Arcwave RTX 4060 Ti 8 Go', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 4282 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'RTX 4060 Ti Dual', 0), ('capacity', 'Capacité', 'السعة', '8 Go GDDR6', 1), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'PCIe 4.0', 2), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '2535 MHz', 3)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('kestrel-b650-carte-mere', 'DEMO-1091', (select id from public.brands where slug = 'kestrel'), (select id from public.categories where slug = 'cartes-meres'), 'Carte mère Kestrel B650 ATX', 'لوحة أم كيستريل B650 ATX', 'Carte mère ATX pour processeurs AM5, Wi-Fi intégré.', 'لوحة أم ATX لمعالجات AM5 مع Wi-Fi مدمج.', 'Carte mère ATX pour processeurs AM5, Wi-Fi intégré.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'لوحة أم ATX لمعالجات AM5 مع Wi-Fi مدمج.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 1890, false, null, null, null, 4, 3, 'auto', 'new', null, null, false, false, 'published', 0, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:motherboard', 'Carte mère Kestrel B650 ATX', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 1474 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'B650 Pro', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'Socket AM5', 1), ('form_factor', 'Format', 'الحجم', 'ATX', 2)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-ram-ddr4-16go', 'DEMO-1098', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'ram'), 'Mémoire RAM Nexo DDR4 16 Go 3200 MHz', 'ذاكرة RAM نيكسو DDR4 16 جيجا 3200 ميغاهرتز', 'Barrette DDR4 pour PC de bureau.', 'شريحة DDR4 للحواسيب المكتبية.', 'Barrette DDR4 pour PC de bureau.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شريحة DDR4 للحواسيب المكتبية.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 490, false, null, null, null, 25, 3, 'auto', 'new', null, null, false, false, 'published', 38, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:ram', 'Mémoire RAM Nexo DDR4 16 Go 3200 MHz', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 382 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('capacity', 'Capacité', 'السعة', '16 Go', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'DDR4', 1), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '3200 MHz', 2), ('form_factor', 'Format', 'الحجم', 'DIMM', 3)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-ram-ddr4-8go-sodimm', 'DEMO-1105', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'ram'), 'Mémoire RAM Nexo DDR4 8 Go SO-DIMM', 'ذاكرة RAM نيكسو DDR4 8 جيجا SO-DIMM', 'Barrette pour PC portable, upgrade rapide.', 'شريحة للحاسوب المحمول، ترقية سريعة.', 'Barrette pour PC portable, upgrade rapide.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شريحة للحاسوب المحمول، ترقية سريعة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 290, false, null, null, null, 2, 3, 'auto', 'new', null, null, false, false, 'published', 27, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:ram', 'Mémoire RAM Nexo DDR4 8 Go SO-DIMM', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 226 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('capacity', 'Capacité', 'السعة', '8 Go', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'DDR4', 1), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '3200 MHz', 2), ('form_factor', 'Format', 'الحجم', 'SO-DIMM', 3)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-ssd-nvme-1to', 'DEMO-1112', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'ssd-hdd'), 'SSD Nexo NVMe 1 To', 'قرص SSD نيكسو NVMe 1 تيرا', 'SSD M.2 NVMe ultra-rapide jusqu’à 3500 Mo/s.', 'قرص M.2 NVMe فائق السرعة حتى 3500 ميغابايت/ث.', 'SSD M.2 NVMe ultra-rapide jusqu’à 3500 Mo/s.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'قرص M.2 NVMe فائق السرعة حتى 3500 ميغابايت/ث.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 790, false, 690, now() - interval '10 days', now() + interval '20 days', 14, 3, 'auto', 'new', null, null, true, false, 'published', 31, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:ssd', 'SSD Nexo NVMe 1 To', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 616 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('capacity', 'Capacité', 'السعة', '1 To', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'M.2 NVMe PCIe 3.0', 1), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '3500 Mo/s', 2)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-ssd-sata-512', 'DEMO-1119', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'ssd-hdd'), 'SSD Nexo SATA 512 Go', 'قرص SSD نيكسو SATA 512 جيجا', 'SSD 2,5" SATA pour redonner vie à un ancien PC.', 'قرص SSD 2.5 بوصة SATA لإحياء حاسوب قديم.', 'SSD 2,5" SATA pour redonner vie à un ancien PC.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'قرص SSD 2.5 بوصة SATA لإحياء حاسوب قديم.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 420, false, null, null, null, 0, 3, 'auto', 'new', null, null, false, false, 'published', 19, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:ssd', 'SSD Nexo SATA 512 Go', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 328 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('capacity', 'Capacité', 'السعة', '512 Go', 0), ('interface', 'Interface / Socket', 'الواجهة / المقبس', 'SATA III', 1), ('speed', 'Fréquence / Vitesse', 'التردد / السرعة', '550 Mo/s', 2), ('form_factor', 'Format', 'الحجم', '2,5"', 3)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('lumina-27-qhd-165', 'DEMO-1126', (select id from public.brands where slug = 'lumina'), (select id from public.categories where slug = 'ecrans'), 'Écran Lumina 27" QHD 165 Hz', 'شاشة لومينا 27 بوصة QHD 165 هرتز', 'Écran gaming IPS 27" fluide et précis.', 'شاشة ألعاب IPS بحجم 27 بوصة سلسة ودقيقة.', 'Écran gaming IPS 27" fluide et précis.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شاشة ألعاب IPS بحجم 27 بوصة سلسة ودقيقة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 2990, false, null, null, null, 5, 3, 'auto', 'new', null, null, false, true, 'published', 3, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:monitor', 'Écran Lumina 27" QHD 165 Hz', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 2332 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('screen_size', 'Taille', 'الحجم', '27"', 0), ('resolution', 'Résolution', 'الدقة', '2560 × 1440 (QHD)', 1), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '165 Hz', 2), ('panel', 'Type de dalle', 'نوع اللوحة', 'IPS', 3), ('ports', 'Connectique', 'المنافذ', 'HDMI 2.0, DisplayPort 1.4', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('lumina-24-fhd', 'DEMO-1133', (select id from public.brands where slug = 'lumina'), (select id from public.categories where slug = 'ecrans'), 'Écran Lumina 24" Full HD', 'شاشة لومينا 24 بوصة Full HD', 'Écran bureautique 24" aux bords fins.', 'شاشة مكتبية 24 بوصة بحواف رفيعة.', 'Écran bureautique 24" aux bords fins.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شاشة مكتبية 24 بوصة بحواف رفيعة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 1290, false, null, null, null, 9, 3, 'auto', 'new', null, null, false, false, 'published', 12, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:monitor', 'Écran Lumina 24" Full HD', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 1006 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('screen_size', 'Taille', 'الحجم', '24"', 0), ('resolution', 'Résolution', 'الدقة', '1920 × 1080 (Full HD)', 1), ('refresh_rate', 'Taux de rafraîchissement', 'معدل التحديث', '75 Hz', 2), ('panel', 'Type de dalle', 'نوع اللوحة', 'IPS', 3), ('ports', 'Connectique', 'المنافذ', 'HDMI, VGA', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('voltara-chargeur-65w-usbc', 'DEMO-1140', (select id from public.brands where slug = 'voltara'), (select id from public.categories where slug = 'chargeurs-adaptateurs'), 'Chargeur Voltara USB-C 65 W', 'شاحن فولتارا USB-C بقدرة 65 واط', 'Chargeur universel USB-C Power Delivery pour PC portables.', 'شاحن عالمي USB-C Power Delivery للحواسيب المحمولة.', 'Chargeur universel USB-C Power Delivery pour PC portables.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شاحن عالمي USB-C Power Delivery للحواسيب المحمولة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 249, false, null, null, null, 30, 3, 'auto', 'new', null, null, true, false, 'published', 44, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:charger', 'Chargeur Voltara USB-C 65 W', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 194 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('voltage', 'Tension', 'الجهد', '5–20 V', 0), ('amperage', 'Intensité', 'شدة التيار', '3,25 A', 1), ('wattage', 'Puissance', 'القدرة', '65 W', 2), ('connector', 'Type de connecteur', 'نوع الموصل', 'USB-C', 3), ('compatibility', 'Marques et appareils compatibles', 'العلامات والأجهزة المتوافقة', 'PC portables USB-C PD (multimarques)', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('voltara-adaptateur-90w-74mm', 'DEMO-1147', (select id from public.brands where slug = 'voltara'), (select id from public.categories where slug = 'chargeurs-adaptateurs'), 'Adaptateur secteur Voltara 90 W — 7,4 mm', 'محول طاقة فولتارا 90 واط — 7.4 ملم', 'Chargeur compatible avec de nombreux PC portables à connecteur 7,4 mm.', 'شاحن متوافق مع العديد من الحواسيب بموصل 7.4 ملم.', 'Chargeur compatible avec de nombreux PC portables à connecteur 7,4 mm.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شاحن متوافق مع العديد من الحواسيب بموصل 7.4 ملم.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 199, false, null, null, null, 12, 3, 'auto', 'new', null, null, false, false, 'published', 26, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:charger', 'Adaptateur secteur Voltara 90 W — 7,4 mm', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 155 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('voltage', 'Tension', 'الجهد', '19,5 V', 0), ('amperage', 'Intensité', 'شدة التيار', '4,62 A', 1), ('wattage', 'Puissance', 'القدرة', '90 W', 2), ('connector', 'Type de connecteur', 'نوع الموصل', '7,4 × 5,0 mm', 3), ('compatibility', 'Marques et appareils compatibles', 'العلامات والأجهزة المتوافقة', 'Modèles à connecteur 7,4 mm', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('voltara-adaptateur-45w-45mm', 'DEMO-1154', (select id from public.brands where slug = 'voltara'), (select id from public.categories where slug = 'chargeurs-adaptateurs'), 'Adaptateur secteur Voltara 45 W — 4,5 mm', 'محول طاقة فولتارا 45 واط — 4.5 ملم', 'Chargeur fin pour ultraportables à connecteur 4,5 mm.', 'شاحن رفيع للحواسيب الخفيفة بموصل 4.5 ملم.', 'Chargeur fin pour ultraportables à connecteur 4,5 mm.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'شاحن رفيع للحواسيب الخفيفة بموصل 4.5 ملم.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 179, false, null, null, null, 3, 3, 'auto', 'new', null, null, false, false, 'published', 17, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:charger', 'Adaptateur secteur Voltara 45 W — 4,5 mm', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 140 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('voltage', 'Tension', 'الجهد', '19,5 V', 0), ('amperage', 'Intensité', 'شدة التيار', '2,31 A', 1), ('wattage', 'Puissance', 'القدرة', '45 W', 2), ('connector', 'Type de connecteur', 'نوع الموصل', '4,5 × 3,0 mm', 3), ('compatibility', 'Marques et appareils compatibles', 'العلامات والأجهزة المتوافقة', 'Modèles à connecteur 4,5 mm', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-combo-clavier-souris', 'DEMO-1161', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'claviers-souris'), 'Combo clavier + souris sans fil Nexo', 'مجموعة لوحة مفاتيح وفأرة لاسلكية نيكسو', 'Clavier AZERTY silencieux et souris ergonomique sans fil.', 'لوحة مفاتيح AZERTY هادئة وفأرة لاسلكية مريحة.', 'Clavier AZERTY silencieux et souris ergonomique sans fil.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'لوحة مفاتيح AZERTY هادئة وفأرة لاسلكية مريحة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 279, false, 229, now() - interval '10 days', now() + interval '20 days', 18, 3, 'auto', 'new', null, null, false, false, 'published', 29, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:keyboard', 'Combo clavier + souris sans fil Nexo', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 218 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'Combo W200', 0), ('color', 'Couleur', 'اللون', 'Noir', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-souris-gaming', 'DEMO-1168', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'claviers-souris'), 'Souris gaming Nexo RGB 12 000 DPI', 'فأرة ألعاب نيكسو RGB بدقة 12000 DPI', 'Souris précise et légère, 6 boutons programmables.', 'فأرة دقيقة وخفيفة بـ 6 أزرار قابلة للبرمجة.', 'Souris précise et légère, 6 boutons programmables.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'فأرة دقيقة وخفيفة بـ 6 أزرار قابلة للبرمجة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 199, false, null, null, null, 15, 3, 'auto', 'new', null, null, false, true, 'published', 7, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:mouse', 'Souris gaming Nexo RGB 12 000 DPI', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 155 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'G12', 0), ('color', 'Couleur', 'اللون', 'Noir', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-casque-gaming', 'DEMO-1175', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'casques-audio'), 'Casque gaming Nexo 7.1', 'سماعة ألعاب نيكسو 7.1', 'Son surround virtuel 7.1 et micro antibruit.', 'صوت محيطي افتراضي 7.1 وميكروفون مانع للضجيج.', 'Son surround virtuel 7.1 et micro antibruit.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'صوت محيطي افتراضي 7.1 وميكروفون مانع للضجيج.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 349, false, null, null, null, 8, 3, 'auto', 'new', null, null, false, false, 'published', 10, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:headset', 'Casque gaming Nexo 7.1', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 272 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'H71', 0), ('color', 'Couleur', 'اللون', 'Noir / Bleu', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-hub-usbc-7en1', 'DEMO-1182', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'accessoires-informatiques'), 'Hub USB-C 7-en-1 Nexo', 'موزع USB-C سبعة في واحد نيكسو', 'HDMI 4K, USB 3.0, lecteur SD et charge 100 W.', 'HDMI 4K و USB 3.0 وقارئ SD وشحن 100 واط.', 'HDMI 4K, USB 3.0, lecteur SD et charge 100 W.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'HDMI 4K و USB 3.0 وقارئ SD وشحن 100 واط.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 259, false, null, null, null, 11, 3, 'auto', 'new', null, null, false, false, 'published', 9, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:cable', 'Hub USB-C 7-en-1 Nexo', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 202 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'Hub 7-1', 0), ('color', 'Couleur', 'اللون', 'Gris', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('nexo-routeur-wifi6', 'DEMO-1189', (select id from public.brands where slug = 'nexo-gear'), (select id from public.categories where slug = 'reseau-connectivite'), 'Routeur Wi-Fi 6 Nexo AX1800', 'موجه Wi-Fi 6 نيكسو AX1800', 'Wi-Fi 6 double bande pour une couverture stable.', 'Wi-Fi 6 ثنائي النطاق لتغطية مستقرة.', 'Wi-Fi 6 double bande pour une couverture stable.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'Wi-Fi 6 ثنائي النطاق لتغطية مستقرة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 599, false, null, null, null, 6, 3, 'auto', 'new', null, null, false, false, 'published', 0, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:router', 'Routeur Wi-Fi 6 Nexo AX1800', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 467 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'AX1800', 0), ('color', 'Couleur', 'اللون', 'Blanc', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('sentrix-camera-ip-4mp', 'DEMO-1196', (select id from public.brands where slug = 'sentrix'), (select id from public.categories where slug = 'cameras-surveillance'), 'Caméra IP Sentrix 4 MP extérieure', 'كاميرا IP سنتريكس 4 ميغابكسل خارجية', 'Caméra étanche avec vision nocturne et détection de mouvement.', 'كاميرا مقاومة للماء برؤية ليلية وكشف الحركة.', 'Caméra étanche avec vision nocturne et détection de mouvement.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'كاميرا مقاومة للماء برؤية ليلية وكشف الحركة.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 690, false, null, null, null, 10, 3, 'auto', 'new', null, null, true, false, 'published', 16, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:camera', 'Caméra IP Sentrix 4 MP extérieure', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 538 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('resolution', 'Résolution', 'الدقة', '4 MP', 0), ('night_vision', 'Vision nocturne', 'الرؤية الليلية', 'Infrarouge 30 m', 1), ('connectivity', 'Connectivité', 'الاتصال', 'PoE', 2), ('storage', 'Stockage', 'التخزين', 'Carte micro-SD / NVR', 3), ('weatherproof', 'Étanchéité', 'مقاومة الماء', 'IP67', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('sentrix-kit-4-cameras', 'DEMO-1203', (select id from public.brands where slug = 'sentrix'), (select id from public.categories where slug = 'cameras-surveillance'), 'Kit Sentrix 4 caméras + enregistreur', 'مجموعة سنتريكس 4 كاميرات + مسجل', 'Kit complet de vidéosurveillance, installation possible.', 'مجموعة مراقبة كاملة، مع إمكانية التركيب.', 'Kit complet de vidéosurveillance, installation possible.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'مجموعة مراقبة كاملة، مع إمكانية التركيب.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 2990, false, 2690, now() - interval '10 days', now() + interval '20 days', 4, 3, 'auto', 'new', null, null, false, false, 'published', 6, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:camera', 'Kit Sentrix 4 caméras + enregistreur', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 2332 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('resolution', 'Résolution', 'الدقة', '2 MP', 0), ('night_vision', 'Vision nocturne', 'الرؤية الليلية', 'Infrarouge 20 m', 1), ('connectivity', 'Connectivité', 'الاتصال', 'Filaire', 2), ('storage', 'Stockage', 'التخزين', 'NVR 1 To', 3), ('weatherproof', 'Étanchéité', 'مقاومة الماء', 'IP66', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('sentrix-camera-wifi-interieure', 'DEMO-1210', (select id from public.brands where slug = 'sentrix'), (select id from public.categories where slug = 'cameras-surveillance'), 'Caméra Wi-Fi Sentrix intérieure 360°', 'كاميرا Wi-Fi سنتريكس داخلية 360 درجة', 'Caméra motorisée avec application mobile et audio bidirectionnel.', 'كاميرا متحركة مع تطبيق هاتف وصوت ثنائي الاتجاه.', 'Caméra motorisée avec application mobile et audio bidirectionnel.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'كاميرا متحركة مع تطبيق هاتف وصوت ثنائي الاتجاه.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 349, false, null, null, null, 0, 3, 'auto', 'new', null, null, false, false, 'published', 21, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:camera', 'Caméra Wi-Fi Sentrix intérieure 360°', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 272 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('resolution', 'Résolution', 'الدقة', '3 MP', 0), ('night_vision', 'Vision nocturne', 'الرؤية الليلية', 'Oui', 1), ('connectivity', 'Connectivité', 'الاتصال', 'Wi-Fi', 2), ('storage', 'Stockage', 'التخزين', 'Carte micro-SD', 3), ('weatherproof', 'Étanchéité', 'مقاومة الماء', 'Non', 4)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('sentrix-alarme-sans-fil', 'DEMO-1217', (select id from public.brands where slug = 'sentrix'), (select id from public.categories where slug = 'systemes-alarme'), 'Kit alarme sans fil Sentrix', 'مجموعة إنذار لاسلكية سنتريكس', 'Centrale, détecteurs de mouvement et d’ouverture, sirène.', 'وحدة مركزية، كاشفات الحركة والفتح، صفارة إنذار.', 'Centrale, détecteurs de mouvement et d’ouverture, sirène.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'وحدة مركزية، كاشفات الحركة والفتح، صفارة إنذار.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 1490, false, null, null, null, 5, 3, 'auto', 'new', null, null, false, true, 'published', 0, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:alarm', 'Kit alarme sans fil Sentrix', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 1162 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('connectivity', 'Connectivité', 'الاتصال', 'Wi-Fi + GSM', 0), ('storage', 'Stockage', 'التخزين', '—', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

with p as (
  insert into public.products (slug, sku, brand_id, category_id, name_fr, name_ar, short_description_fr, short_description_ar, description_fr, description_ar, price, price_on_request, promo_price, promo_starts_at, promo_ends_at, stock, low_stock_threshold, availability_mode, condition, warranty_fr, warranty_ar, is_featured, is_new_arrival, status, sales_count, is_demo)
  values ('voltara-multiprise-parafoudre', 'DEMO-1224', (select id from public.brands where slug = 'voltara'), (select id from public.categories where slug = 'electricite'), 'Multiprise parafoudre Voltara 6 prises', 'مقبس متعدد فولتارا بحماية من الصواعق 6 منافذ', 'Protection de vos appareils contre les surtensions.', 'حماية أجهزتك من ارتفاع الجهد.', 'Protection de vos appareils contre les surtensions.

## Produit de démonstration
Ce produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.', 'حماية أجهزتك من ارتفاع الجهد.

## منتج تجريبي
هذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.', 149, false, null, null, null, 20, 3, 'auto', 'new', null, null, false, false, 'published', 13, true)
  on conflict (slug) do nothing returning id
), img as (
  insert into public.product_images (product_id, url, alt_fr, sort_order) select id, 'art:electric', 'Multiprise parafoudre Voltara 6 prises', 0 from p
), cost as (
  insert into public.product_costs (product_id, purchase_cost) select id, 116 from p
)
insert into public.product_specifications (product_id, key, label_fr, label_ar, value, sort_order)
select p.id, s.key, s.label_fr, s.label_ar, s.value, s.ord from p, (values ('model', 'Modèle', 'الموديل', 'MP6', 0), ('color', 'Couleur', 'اللون', 'Blanc', 1)) as s(key, label_fr, label_ar, value, ord) where s.key is not null;

-- Refresh search documents now that specifications exist.
update public.products set updated_at = now() where is_demo;

insert into public.delivery_zones (city_fr, city_ar, fee, free_threshold, estimated_delay_fr, estimated_delay_ar, is_active, sort_order, is_demo) values ('Settat', 'سطات', 20, 1000, '24 h (démo)', '24 ساعة (تجريبي)', true, 10, true);
insert into public.delivery_zones (city_fr, city_ar, fee, free_threshold, estimated_delay_fr, estimated_delay_ar, is_active, sort_order, is_demo) values ('Berrechid', 'برشيد', 30, null, '24–48 h (démo)', '24–48 ساعة (تجريبي)', true, 20, true);
insert into public.delivery_zones (city_fr, city_ar, fee, free_threshold, estimated_delay_fr, estimated_delay_ar, is_active, sort_order, is_demo) values ('Casablanca', 'الدار البيضاء', 40, null, '48 h (démo)', '48 ساعة (تجريبي)', true, 30, true);
insert into public.delivery_zones (city_fr, city_ar, fee, free_threshold, estimated_delay_fr, estimated_delay_ar, is_active, sort_order, is_demo) values ('Autres villes du Maroc', 'مدن مغربية أخرى', 50, null, '2–4 jours (démo)', '2–4 أيام (تجريبي)', true, 40, true);
