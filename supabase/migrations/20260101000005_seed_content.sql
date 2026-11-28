-- ═══════════════════════════════════════════════════════════════════════
-- ELECTRO WADIA — 0005 · Initial content (GENERATED — do not edit by hand)
-- Source: src/config/default-settings.ts & src/config/initial-content.ts
-- Regenerate: node scripts/generate-seed-sql.mjs
-- Contains the real business structure only: no products, prices or fake data.
-- Delivery zones/fees are intentionally NOT seeded: configure them in Admin.
-- ═══════════════════════════════════════════════════════════════════════

insert into public.site_settings (id, data) values (1, '{"general":{"businessName":"ELECTRO WADIA","slogan":{"fr":"Vente • Réparation • Installation","ar":"بيع • إصلاح • تركيب"},"description":{"fr":"ELECTRO WADIA, votre magasin d''informatique et d''électronique à Settat : vente d''ordinateurs portables et de bureau, PC gaming, composants et accessoires, réparation et maintenance informatique, installation de caméras de surveillance, de systèmes d''alarme et services d''électricité générale.","ar":"إلكترو وادية، متجركم للإعلاميات والإلكترونيات بسطات: بيع الحواسيب المحمولة والمكتبية وحواسيب الألعاب والمكونات والإكسسوارات، إصلاح وصيانة الحواسيب، تركيب كاميرات المراقبة وأنظمة الإنذار وخدمات الكهرباء العامة."},"address":{"fr":"Al Akouas, côté Habibi, Settat, Maroc","ar":"الأقواس، جهة حبيبي، سطات، المغرب"},"city":"Settat","mapUrl":null,"logoUrl":null,"faviconUrl":null,"email":null,"hours":null},"contact":{"phones":[{"id":"phone-1","label":{"fr":"Principal","ar":"الرئيسي"},"number":"+212620022213","hasWhatsApp":true},{"id":"phone-2","label":{"fr":"Secondaire","ar":"الثانوي"},"number":"+212762598742","hasWhatsApp":true}]},"whatsapp":{"activeOrderPhoneId":"phone-1","contactPhoneId":"phone-1","floatingButton":true,"orderingEnabled":true,"productOrderEnabled":true,"cartOrderEnabled":true,"serviceRequestsEnabled":true,"templates":{"contact":{"fr":"Bonjour {business},\n\nJe souhaite avoir des informations.","ar":"السلام عليكم {business}،\n\nأود الحصول على بعض المعلومات."},"product":{"fr":"Bonjour {business},\n\nJe souhaite commander ce produit :\n\nProduit : {product}\nRéférence : {sku}\nQuantité : {quantity}\nPrix : {price}\n\n{url}\n\nMerci de me confirmer sa disponibilité.","ar":"السلام عليكم {business}،\n\nأود طلب هذا المنتج:\n\nالمنتج: {product}\nالمرجع: {sku}\nالكمية: {quantity}\nالسعر: {price}\n\n{url}\n\nالمرجو تأكيد توفره."},"cart":{"fr":"Bonjour {business},\n\nJe souhaite commander les produits suivants :\n\nRéférence de commande : {reference}\n\n{items}\n\nSous-total : {subtotal}\nLivraison : {delivery}\nTotal : {total}\n\nNom : {name}\nVille : {city}\nMode de réception : {deliveryMethod}\n\nMerci de me confirmer la disponibilité de ma commande.","ar":"السلام عليكم {business}،\n\nأود طلب المنتجات التالية:\n\nمرجع الطلب: {reference}\n\n{items}\n\nالمجموع الفرعي: {subtotal}\nالتوصيل: {delivery}\nالمجموع: {total}\n\nالاسم: {name}\nالمدينة: {city}\nطريقة الاستلام: {deliveryMethod}\n\nالمرجو تأكيد توفر طلبي."},"repair":{"fr":"Bonjour {business},\n\nJe souhaite un devis de réparation.\n\nRéférence : {reference}\nService : {service}\nAppareil : {device}\nMarque / modèle : {brandModel}\nProblème : {problem}\nNom : {name}\n\nMerci.","ar":"السلام عليكم {business}،\n\nأود الحصول على عرض سعر للإصلاح.\n\nالمرجع: {reference}\nالخدمة: {service}\nالجهاز: {device}\nالعلامة / الموديل: {brandModel}\nالمشكل: {problem}\nالاسم: {name}\n\nشكراً."},"installation":{"fr":"Bonjour {business},\n\nJe souhaite un devis d''installation.\n\nRéférence : {reference}\nService : {service}\nInstallation : {device}\nDétails : {problem}\nNom : {name}\n\nMerci.","ar":"السلام عليكم {business}،\n\nأود الحصول على عرض سعر للتركيب.\n\nالمرجع: {reference}\nالخدمة: {service}\nالتركيب: {device}\nالتفاصيل: {problem}\nالاسم: {name}\n\nشكراً."}}},"appearance":{"primaryColor":"#2563EB","accentColor":"#00BFFF","navyColor":"#071323","defaultTheme":"system","announcement":{"enabled":true,"items":[{"fr":"Paiement à la livraison ou en magasin","ar":"الدفع عند الاستلام أو في المتجر"},{"fr":"Commandez facilement via WhatsApp","ar":"اطلبوا بسهولة عبر واتساب"},{"fr":"Réparation & maintenance informatique à Settat","ar":"إصلاح وصيانة الحواسيب بسطات"}]},"hero":{"eyebrow":{"fr":"Informatique & électronique à Settat","ar":"الإعلاميات والإلكترونيات بسطات"},"title":{"fr":"La technologie qui vous accompagne, au quotidien.","ar":"التكنولوجيا التي ترافقكم كل يوم."},"subtitle":{"fr":"PC portables, PC gaming, composants et accessoires. Réparation, surveillance et installation par une équipe de proximité.","ar":"حواسيب محمولة، حواسيب الألعاب، مكونات وإكسسوارات. إصلاح ومراقبة وتركيب من طرف فريق قريب منكم."},"primaryCta":{"label":{"fr":"Découvrir la boutique","ar":"اكتشف المتجر"},"href":"/boutique"},"secondaryCta":{"label":{"fr":"Réparer mon PC","ar":"إصلاح حاسوبي"},"href":"/services/reparation"}},"footerNote":null,"advantages":[{"icon":"wrench","title":{"fr":"Atelier de réparation","ar":"ورشة إصلاح"},"text":{"fr":"Diagnostic, réparation et mise à niveau de vos appareils.","ar":"تشخيص وإصلاح وترقية أجهزتكم."}},{"icon":"banknote","title":{"fr":"Paiement à la livraison","ar":"الدفع عند الاستلام"},"text":{"fr":"Aucun paiement en ligne : payez à la réception ou en magasin.","ar":"لا دفع عبر الإنترنت: ادفع عند الاستلام أو في المتجر."}},{"icon":"message-circle","title":{"fr":"Conseil sur WhatsApp","ar":"استشارة عبر واتساب"},"text":{"fr":"Une question ? Écrivez-nous, nous vous répondons.","ar":"لديك سؤال؟ راسلنا وسنجيبك."}},{"icon":"store","title":{"fr":"Magasin à Settat","ar":"متجر بسطات"},"text":{"fr":"Venez voir et tester les produits sur place.","ar":"تفضلوا لمعاينة المنتجات وتجربتها في عين المكان."}}]},"commerce":{"minimumOrderAmount":0,"freeDeliveryThreshold":null,"pickupEnabled":true,"homeDeliveryEnabled":true,"pickupInfo":{"fr":"Retrait au magasin ELECTRO WADIA — Al Akouas, côté Habibi, Settat. Nous vous contactons lorsque votre commande est prête.","ar":"الاستلام من متجر إلكترو وادية — الأقواس، جهة حبيبي، سطات. نتصل بكم عندما يكون طلبكم جاهزاً."},"deliveryInstructions":null,"orderConfirmationMessage":{"fr":"Notre équipe vous contactera pour confirmer votre commande avant toute expédition.","ar":"سيتصل بكم فريقنا لتأكيد طلبكم قبل أي إرسال."},"maxQuantityPerItem":10},"social":{"facebook":null,"instagram":null,"tiktok":null,"youtube":null,"other":[]},"seo":{"siteTitle":{"fr":"ELECTRO WADIA — Informatique, réparation et installation à Settat","ar":"إلكترو وادية — الإعلاميات والإصلاح والتركيب بسطات"},"metaDescription":{"fr":"Vente d''ordinateurs portables, PC gaming, composants et accessoires, réparation informatique, caméras de surveillance et alarmes à Settat. Paiement à la livraison, commande via WhatsApp.","ar":"بيع الحواسيب المحمولة وحواسيب الألعاب والمكونات والإكسسوارات، إصلاح الحواسيب، كاميرات المراقبة والإنذار بسطات. الدفع عند الاستلام والطلب عبر واتساب."},"ogImageUrl":null}}'::jsonb)
on conflict (id) do nothing;

insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('pc-portables', 'PC Portables', 'حواسيب محمولة', null, 'laptop', 10, true, 'computer') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('pc-de-bureau', 'PC de Bureau', 'حواسيب مكتبية', null, 'desktop', 20, true, 'computer') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('pc-gaming', 'PC Gaming', 'حواسيب الألعاب', null, 'gaming', 30, true, 'computer') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('composants-informatiques', 'Composants Informatiques', 'مكونات الحاسوب', null, 'components', 40, true, 'component') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('ecrans', 'Écrans', 'الشاشات', null, 'monitor', 50, true, 'screen') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('chargeurs-adaptateurs', 'Chargeurs & Adaptateurs', 'الشواحن والمحولات', null, 'charger', 60, true, 'charger') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('claviers-souris', 'Claviers & Souris', 'لوحات المفاتيح والفئران', null, 'keyboard', 70, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('casques-audio', 'Casques & Audio', 'السماعات والصوت', null, 'audio', 80, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('accessoires-informatiques', 'Accessoires Informatiques', 'إكسسوارات الحاسوب', null, 'accessories', 90, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('reseau-connectivite', 'Réseau & Connectivité', 'الشبكات والاتصال', null, 'network', 100, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('cameras-surveillance', 'Caméras de Surveillance', 'كاميرات المراقبة', null, 'camera', 110, true, 'camera') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('systemes-alarme', 'Systèmes d''Alarme', 'أنظمة الإنذار', null, 'alarm', 120, true, 'camera') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('electricite', 'Électricité', 'الكهرباء', null, 'electric', 130, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('autres-produits', 'Autres Produits', 'منتجات أخرى', null, 'other', 140, true, 'generic') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('processeurs', 'Processeurs', 'المعالجات', (select id from public.categories where slug = 'composants-informatiques'), 'cpu', 41, true, 'component') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('cartes-graphiques', 'Cartes Graphiques', 'بطاقات الرسومات', (select id from public.categories where slug = 'composants-informatiques'), 'gpu', 42, true, 'component') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('cartes-meres', 'Cartes Mères', 'اللوحات الأم', (select id from public.categories where slug = 'composants-informatiques'), 'motherboard', 43, true, 'component') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('ram', 'RAM', 'ذاكرة RAM', (select id from public.categories where slug = 'composants-informatiques'), 'ram', 44, true, 'component') on conflict (slug) do nothing;
insert into public.categories (slug, name_fr, name_ar, parent_id, icon, sort_order, is_visible, spec_template) values ('ssd-hdd', 'SSD & HDD', 'أقراص SSD و HDD', (select id from public.categories where slug = 'composants-informatiques'), 'storage', 45, true, 'component') on conflict (slug) do nothing;

insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('reparation-pc-portable', 'repair', 'Réparation de PC portable', 'إصلاح الحاسوب المحمول', 'Panne d’alimentation, carte mère, charnières, connecteurs et autres pannes matérielles.', 'أعطال الطاقة واللوحة الأم والمفصلات والموصلات وغيرها.', 'laptop', null, true, 10) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('reparation-pc-bureau', 'repair', 'Réparation de PC de bureau', 'إصلاح الحاسوب المكتبي', 'Remplacement d’alimentation, de composants et remise en état complète.', 'استبدال مزود الطاقة والمكونات والإصلاح الشامل.', 'desktop', null, true, 20) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('reparation-pc-gaming', 'repair', 'Réparation de PC gaming', 'إصلاح حواسيب الألعاب', 'Diagnostic des performances, refroidissement, carte graphique et stabilité.', 'تشخيص الأداء والتبريد وبطاقة الرسومات والاستقرار.', 'gaming', null, true, 30) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('diagnostic-informatique', 'repair', 'Diagnostic informatique', 'تشخيص الحاسوب', 'Identification précise de la panne avant toute intervention.', 'تحديد دقيق للعطل قبل أي تدخل.', 'diagnostic', null, true, 40) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('depannage-materiel', 'repair', 'Dépannage matériel', 'إصلاح الأعطال المادية', 'Écran noir, redémarrages, surchauffe, périphériques non reconnus.', 'شاشة سوداء، إعادة التشغيل، ارتفاع الحرارة، أجهزة غير معروفة.', 'troubleshoot', null, true, 50) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('installation-windows', 'repair', 'Installation de Windows', 'تثبيت ويندوز', 'Installation propre du système, pilotes et mises à jour.', 'تثبيت نظيف للنظام والتعريفات والتحديثات.', 'windows', null, true, 60) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('installation-logiciels', 'repair', 'Installation de logiciels', 'تثبيت البرامج', 'Bureautique, outils professionnels et logiciels du quotidien.', 'برامج المكتب والأدوات المهنية والبرامج اليومية.', 'software', null, true, 70) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('remplacement-ecran-pc-portable', 'repair', 'Remplacement d’écran de PC portable', 'استبدال شاشة الحاسوب المحمول', 'Écran cassé, lignes, taches ou rétroéclairage défaillant.', 'شاشة مكسورة، خطوط، بقع أو إضاءة خلفية معطلة.', 'monitor', null, true, 80) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('remplacement-clavier', 'repair', 'Remplacement de clavier', 'استبدال لوحة المفاتيح', 'Touches défectueuses ou clavier endommagé par un liquide.', 'أزرار معطلة أو لوحة متضررة بسائل.', 'keyboard', null, true, 90) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('remplacement-batterie', 'repair', 'Remplacement de batterie', 'استبدال البطارية', 'Autonomie faible, batterie gonflée ou qui ne charge plus.', 'شحن ضعيف، بطارية منتفخة أو لا تشحن.', 'battery', null, true, 100) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('upgrade-ram-ssd', 'repair', 'Upgrade RAM & SSD', 'ترقية الذاكرة و SSD', 'Ajout de mémoire et passage au SSD pour un PC plus rapide.', 'إضافة ذاكرة والانتقال إلى SSD لحاسوب أسرع.', 'ram', null, true, 110) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('nettoyage-pc', 'repair', 'Nettoyage d’ordinateur', 'تنظيف الحاسوب', 'Dépoussiérage interne pour un meilleur refroidissement.', 'إزالة الغبار الداخلي لتبريد أفضل.', 'cleaning', null, true, 120) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('changement-pate-thermique', 'repair', 'Changement de pâte thermique', 'تغيير المعجون الحراري', 'Réduction de la température du processeur et de la carte graphique.', 'خفض حرارة المعالج وبطاقة الرسومات.', 'thermal', null, true, 130) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('installation-cameras-surveillance', 'installation', 'Installation de caméras de surveillance', 'تركيب كاميرات المراقبة', 'Étude, installation et configuration de caméras pour maisons, commerces et bureaux.', 'دراسة وتركيب وإعداد الكاميرات للمنازل والمحلات والمكاتب.', 'camera', null, true, 140) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('installation-systeme-alarme', 'installation', 'Installation de systèmes d’alarme', 'تركيب أنظمة الإنذار', 'Mise en place et configuration de systèmes d’alarme et de détection.', 'تركيب وإعداد أنظمة الإنذار والكشف.', 'alarm', null, true, 150) on conflict (slug) do nothing;
insert into public.repair_services (slug, kind, name_fr, name_ar, description_fr, description_ar, icon, price_from, is_visible, sort_order) values ('services-electricite', 'electrical', 'Services d’électricité générale', 'خدمات الكهرباء العامة', 'Installation et dépannage électrique pour particuliers et professionnels.', 'تركيب وإصلاح الأعطال الكهربائية للأفراد والمهنيين.', 'electric', null, true, 160) on conflict (slug) do nothing;

insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('categories', true, 10, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('featured', true, 20, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('promotions', true, 30, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('best_sellers', true, 40, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('new_arrivals', true, 50, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('gaming', true, 60, 'pc-gaming') on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('repair', true, 70, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('laptops', true, 80, 'pc-portables') on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('accessories', true, 90, 'accessoires-informatiques') on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('surveillance', true, 100, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('advantages', true, 110, null) on conflict (key) do nothing;
insert into public.homepage_sections (key, is_visible, sort_order, category_slug) values ('contact', true, 120, null) on conflict (key) do nothing;

insert into public.payment_methods (code, label_fr, label_ar, description_fr, description_ar, is_enabled, delivery_methods, sort_order) values ('cash_on_delivery', 'Paiement à la livraison', 'الدفع عند الاستلام', 'Vous payez en espèces à la réception de votre commande.', 'تدفع نقداً عند استلام طلبك.', true, array['home_delivery']::public.delivery_method[], 10) on conflict (code) do nothing;
insert into public.payment_methods (code, label_fr, label_ar, description_fr, description_ar, is_enabled, delivery_methods, sort_order) values ('pay_in_store', 'Paiement en magasin', 'الدفع في المتجر', 'Vous payez lors du retrait de votre commande au magasin.', 'تدفع عند استلام طلبك من المتجر.', true, array['store_pickup']::public.delivery_method[], 20) on conflict (code) do nothing;

insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('about', 'À propos d’ELECTRO WADIA', 'من نحن', '## Qui sommes-nous ?
ELECTRO WADIA est un magasin d’informatique et d’électronique situé à Al Akouas, côté Habibi, à Settat.

## Nos activités
- Vente d’ordinateurs portables, de bureau et de PC gaming
- Composants et accessoires informatiques, chargeurs et adaptateurs
- Réparation, maintenance et mise à niveau d’ordinateurs
- Installation de caméras de surveillance et de systèmes d’alarme
- Services d’électricité générale

## Notre engagement
[À compléter par ELECTRO WADIA]', '## من نحن؟
إلكترو وادية متجر للإعلاميات والإلكترونيات يقع بالأقواس، جهة حبيبي، بسطات.

## أنشطتنا
- بيع الحواسيب المحمولة والمكتبية وحواسيب الألعاب
- مكونات وإكسسوارات الحاسوب والشواحن والمحولات
- إصلاح وصيانة وترقية الحواسيب
- تركيب كاميرات المراقبة وأنظمة الإنذار
- خدمات الكهرباء العامة

## التزامنا
[يُستكمل من طرف إلكترو وادية]', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('faq', 'Questions fréquentes', 'الأسئلة الشائعة', '### Comment passer commande ?
Ajoutez vos produits au panier puis validez la commande sur le site, ou envoyez votre panier sur WhatsApp. Notre équipe vous contacte pour confirmer.

### Quels sont les modes de paiement ?
Paiement à la livraison ou paiement en magasin. Aucun paiement en ligne n’est demandé.

### Puis-je retirer ma commande au magasin ?
Oui, choisissez « Retrait en magasin » lors de la commande.

### Réparez-vous les ordinateurs ?
Oui : diagnostic, réparation, remplacement d’écran, de clavier ou de batterie, upgrade RAM & SSD, nettoyage. Demandez un devis depuis la page Réparation.

### Quels sont les délais et frais de livraison ?
Ils dépendent de votre ville et sont affichés lors de la commande. [À compléter par ELECTRO WADIA]', '### كيف أقوم بالطلب؟
أضف منتجاتك إلى السلة ثم أكّد الطلب على الموقع، أو أرسل سلتك عبر واتساب. يتصل بك فريقنا للتأكيد.

### ما هي طرق الدفع؟
الدفع عند الاستلام أو الدفع في المتجر. لا يُطلب أي دفع عبر الإنترنت.

### هل يمكنني استلام طلبي من المتجر؟
نعم، اختر « الاستلام من المتجر » عند الطلب.

### هل تصلحون الحواسيب؟
نعم: تشخيص، إصلاح، استبدال الشاشة أو لوحة المفاتيح أو البطارية، ترقية الذاكرة و SSD، تنظيف. اطلب عرض سعر من صفحة الإصلاح.

### ما هي آجال ورسوم التوصيل؟
تختلف حسب مدينتك وتظهر عند الطلب. [يُستكمل من طرف إلكترو وادية]', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('delivery', 'Livraison', 'التوصيل', '## Modes de réception
- **Livraison à domicile** : les frais dépendent de la ville et sont affichés avant la confirmation de la commande.
- **Retrait en magasin** : à Al Akouas, côté Habibi, Settat.

## Délais
[À compléter par ELECTRO WADIA]

## Paiement
Paiement à la livraison ou en magasin.', '## طرق الاستلام
- **التوصيل إلى المنزل**: تختلف الرسوم حسب المدينة وتظهر قبل تأكيد الطلب.
- **الاستلام من المتجر**: بالأقواس، جهة حبيبي، سطات.

## الآجال
[يُستكمل من طرف إلكترو وادية]

## الدفع
الدفع عند الاستلام أو في المتجر.', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('privacy', 'Politique de confidentialité', 'سياسة الخصوصية', '## Données collectées
Lors d’une commande ou d’une demande de devis, nous collectons uniquement les informations nécessaires : nom, téléphone, ville, adresse de livraison et remarques.

## Utilisation
Ces données servent exclusivement au traitement de votre commande ou de votre demande et à vous recontacter.

## Conservation et droits
[À compléter par ELECTRO WADIA] (durée de conservation, conformité à la loi 09-08 et déclaration CNDP le cas échéant, contact pour exercer vos droits).

## Stockage local
Le panier, les favoris et vos préférences (langue, thème) sont enregistrés sur votre appareil.', '## البيانات المجمعة
عند الطلب أو طلب عرض سعر، نجمع فقط المعلومات الضرورية: الاسم، الهاتف، المدينة، عنوان التوصيل والملاحظات.

## الاستعمال
تُستعمل هذه البيانات حصرياً لمعالجة طلبك والتواصل معك.

## المدة والحقوق
[يُستكمل من طرف إلكترو وادية] (مدة الحفظ، الامتثال للقانون 09-08 والتصريح لدى اللجنة الوطنية لمراقبة حماية المعطيات عند الاقتضاء، وسيلة ممارسة حقوقك).

## التخزين المحلي
تُحفظ السلة والمفضلة وتفضيلاتك (اللغة، المظهر) على جهازك.', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('terms', 'Conditions générales de vente', 'الشروط العامة للبيع', '## Objet
Les présentes conditions encadrent les ventes réalisées par ELECTRO WADIA via ce site.

## Commandes
Toute commande passée sur le site ou via WhatsApp est confirmée par notre équipe avant expédition. Les prix affichés sont en dirhams marocains (DH).

## Paiement
Paiement à la livraison ou en magasin.

## Autres dispositions
[À compléter par ELECTRO WADIA]', '## الموضوع
تنظم هذه الشروط المبيعات التي تتم عبر هذا الموقع من طرف إلكترو وادية.

## الطلبات
كل طلب عبر الموقع أو واتساب يؤكده فريقنا قبل الإرسال. الأسعار المعروضة بالدرهم المغربي.

## الدفع
الدفع عند الاستلام أو في المتجر.

## مقتضيات أخرى
[يُستكمل من طرف إلكترو وادية]', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('returns', 'Retours & garantie', 'الإرجاع والضمان', '## Garantie
La garantie dépend de chaque produit et est indiquée sur sa fiche lorsqu’elle s’applique.

## Retours
[À compléter par ELECTRO WADIA] (conditions, délai, état du produit, procédure).', '## الضمان
يختلف الضمان حسب كل منتج ويُذكر في صفحته عند وجوده.

## الإرجاع
[يُستكمل من طرف إلكترو وادية] (الشروط، الأجل، حالة المنتج، المسطرة).', false) on conflict (slug) do nothing;
insert into public.content_pages (slug, title_fr, title_ar, body_fr, body_ar, is_approved) values ('contact', 'Contact', 'اتصل بنا', 'Notre équipe vous répond par téléphone, sur WhatsApp ou directement en magasin.', 'يجيبكم فريقنا عبر الهاتف أو واتساب أو مباشرة في المتجر.', true) on conflict (slug) do nothing;

insert into public.banners (title_fr, title_ar, subtitle_fr, subtitle_ar, cta_label_fr, cta_label_ar, cta_href, tone, placement, is_visible, sort_order) select 'Votre PC est lent ou en panne ?', 'حاسوبك بطيء أو معطل؟', 'Diagnostic, réparation, upgrade RAM & SSD dans notre atelier à Settat.', 'تشخيص وإصلاح وترقية الذاكرة و SSD في ورشتنا بسطات.', 'Demander un devis', 'اطلب عرض سعر', '/devis?type=repair', 'purple', 'promo', true, 10 where not exists (select 1 from public.banners where title_fr = 'Votre PC est lent ou en panne ?');
insert into public.banners (title_fr, title_ar, subtitle_fr, subtitle_ar, cta_label_fr, cta_label_ar, cta_href, tone, placement, is_visible, sort_order) select 'Sécurisez votre maison ou votre commerce', 'أمّن منزلك أو محلك التجاري', 'Installation de caméras de surveillance et de systèmes d’alarme.', 'تركيب كاميرات المراقبة وأنظمة الإنذار.', 'Nos solutions', 'حلولنا', '/services/installation', 'navy', 'promo', true, 20 where not exists (select 1 from public.banners where title_fr = 'Sécurisez votre maison ou votre commerce');
