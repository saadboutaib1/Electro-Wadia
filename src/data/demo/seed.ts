/**
 * ⚠️ DEVELOPMENT / DEMO DATA ONLY — ENTIRELY FICTIONAL.
 * Brands, products, prices, stock levels, orders and requests below are
 * invented for demonstrating the interface. They are flagged `isDemo` and are
 * never part of the production database (see `supabase/seed.sql` for the
 * equivalent dev-only SQL seed).
 */
import { DEFAULT_SETTINGS } from '../../config/default-settings.ts'
import {
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_HOME_SECTIONS,
  INITIAL_PAGES,
  INITIAL_PAYMENT_METHODS,
  INITIAL_SERVICES,
} from '../../config/initial-content.ts'
import { specFieldsFor } from '../../lib/spec-templates.ts'
import type {
  AdminProduct,
  AuditLog,
  Brand,
  DeliveryZone,
  InventoryMovement,
  MediaAsset,
  Order,
  OrderStatus,
  ProductCondition,
  ServiceRequest,
  SiteSettings,
  SpecTemplateKey,
} from '@/types/domain'

const brand = (id: string, name: string, sortOrder: number): Brand => ({
  id,
  slug: name.toLowerCase().replace(/\s+/g, '-'),
  name,
  logoUrl: null,
  isVisible: true,
  sortOrder,
})

export const DEMO_BRANDS: Brand[] = [
  brand('br-orbix', 'Orbix', 10),
  brand('br-zentro', 'Zentro', 20),
  brand('br-arcwave', 'Arcwave', 30),
  brand('br-voltara', 'Voltara', 40),
  brand('br-kestrel', 'Kestrel', 50),
  brand('br-lumina', 'Lumina', 60),
  brand('br-sentrix', 'Sentrix', 70),
  brand('br-nexo', 'Nexo Gear', 80),
]

const TEMPLATE_BY_CATEGORY: Record<string, SpecTemplateKey> = Object.fromEntries(
  INITIAL_CATEGORIES.map((c) => [c.id, c.specTemplate]),
)

interface DemoProductDef {
  slug: string
  fr: string
  ar: string
  cat: string
  brand: string
  art: string
  price: number | null
  promo?: number
  cost?: number
  stock: number
  condition?: ProductCondition
  featured?: boolean
  isNew?: boolean
  sold?: number
  specs?: Record<string, string>
  shortFr: string
  shortAr: string
  warrantyFr?: string
  warrantyAr?: string
  onOrder?: boolean
  daysAgo: number
}

const day = 86_400_000
const BASE = Date.now()
const iso = (daysAgo: number) => new Date(BASE - daysAgo * day).toISOString()

let skuCounter = 1000

function makeProduct(d: DemoProductDef): AdminProduct {
  const template = TEMPLATE_BY_CATEGORY[d.cat] ?? 'generic'
  const fields = specFieldsFor(template)
  const specs = Object.entries(d.specs ?? {}).map(([key, value], i) => {
    const field = fields.find((f) => f.key === key)
    return { key, label: field?.label ?? { fr: key, ar: null }, value, sortOrder: i }
  })
  skuCounter += 7
  return {
    id: `p-${d.slug}`,
    slug: d.slug,
    sku: `DEMO-${skuCounter}`,
    brandId: d.brand,
    categoryId: d.cat,
    name: { fr: d.fr, ar: d.ar },
    shortDescription: { fr: d.shortFr, ar: d.shortAr },
    description: {
      fr: `${d.shortFr}\n\n## Produit de démonstration\nCe produit est fictif : il sert uniquement à présenter le fonctionnement de la boutique. Le prix, le stock et les caractéristiques ne correspondent à aucun article réel.`,
      ar: `${d.shortAr}\n\n## منتج تجريبي\nهذا المنتج وهمي ويُستعمل فقط لعرض طريقة عمل المتجر. السعر والمخزون والمواصفات لا تطابق أي منتج حقيقي.`,
    },
    images: [
      { id: `img-${d.slug}-1`, url: `art:${d.art}`, alt: { fr: d.fr, ar: d.ar }, sortOrder: 0 },
      { id: `img-${d.slug}-2`, url: `art:${d.art}?v=2`, alt: { fr: d.fr, ar: d.ar }, sortOrder: 1 },
    ],
    price: d.price,
    priceOnRequest: d.price == null,
    promoPrice: d.promo ?? null,
    promoStartsAt: d.promo ? iso(10) : null,
    promoEndsAt: d.promo ? new Date(BASE + 20 * day).toISOString() : null,
    stock: d.stock,
    lowStockThreshold: 3,
    availabilityMode: d.onOrder ? 'on_order' : 'auto',
    condition: d.condition ?? 'new',
    warranty: d.warrantyFr ? { fr: d.warrantyFr, ar: d.warrantyAr ?? null } : null,
    specs,
    isFeatured: d.featured ?? false,
    isNewArrival: d.isNew ?? false,
    status: 'published',
    salesCount: d.sold ?? 0,
    seoTitle: null,
    seoDescription: null,
    isDemo: true,
    purchaseCost: d.cost ?? (d.price ? Math.round(d.price * 0.78) : null),
    createdAt: iso(d.daysAgo),
    updatedAt: iso(Math.max(0, d.daysAgo - 1)),
  }
}

const W_FR = 'Garantie de démonstration (fictive)'
const W_AR = 'ضمان تجريبي (وهمي)'

const DEMO_PRODUCT_DEFS: DemoProductDef[] = [
  // Laptops
  {
    slug: 'orbix-probook-15-i5',
    fr: 'Orbix ProBook 15 — Core i5 12e gén.',
    ar: 'أوربكس بروبوك 15 — كور i5 الجيل 12',
    cat: 'cat-laptops',
    brand: 'br-orbix',
    art: 'laptop',
    price: 6990,
    promo: 6490,
    stock: 8,
    featured: true,
    sold: 14,
    daysAgo: 40,
    shortFr: 'PC portable polyvalent 15,6" pour le travail et les études.',
    shortAr: 'حاسوب محمول متعدد الاستعمالات 15.6 بوصة للعمل والدراسة.',
    warrantyFr: W_FR,
    warrantyAr: W_AR,
    specs: {
      cpu: 'Intel Core i5-1235U',
      cpu_generation: '12e génération',
      ram_size: '8 Go',
      ram_type: 'DDR4',
      ssd: '512 Go NVMe',
      gpu: 'Intel Iris Xe',
      screen_size: '15,6"',
      resolution: '1920 × 1080 (Full HD)',
      refresh_rate: '60 Hz',
      os: 'Windows 11 Pro',
      connectivity: 'Wi-Fi 6, Bluetooth 5.2, USB-C',
    },
  },
  {
    slug: 'orbix-probook-14-i7',
    fr: 'Orbix ProBook 14 — Core i7 13e gén.',
    ar: 'أوربكس بروبوك 14 — كور i7 الجيل 13',
    cat: 'cat-laptops',
    brand: 'br-orbix',
    art: 'laptop',
    price: 9490,
    stock: 4,
    featured: true,
    isNew: true,
    sold: 6,
    daysAgo: 6,
    shortFr: 'Ultraportable 14" performant, léger et endurant.',
    shortAr: 'حاسوب خفيف 14 بوصة بأداء عالٍ وبطارية طويلة.',
    warrantyFr: W_FR,
    warrantyAr: W_AR,
    specs: {
      cpu: 'Intel Core i7-1355U',
      cpu_generation: '13e génération',
      ram_size: '16 Go',
      ram_type: 'DDR5',
      ssd: '1 To NVMe',
      gpu: 'Intel Iris Xe',
      screen_size: '14"',
      resolution: '1920 × 1200 (WUXGA)',
      refresh_rate: '60 Hz',
      os: 'Windows 11 Pro',
      battery: 'Neuve',
      connectivity: 'Wi-Fi 6E, Thunderbolt 4',
    },
  },
  {
    slug: 'zentro-elitebook-840-reconditionne',
    fr: 'Zentro EliteBook 840 — Reconditionné',
    ar: 'زينترو إليت بوك 840 — مجدَّد',
    cat: 'cat-laptops',
    brand: 'br-zentro',
    art: 'laptop',
    price: 4290,
    promo: 3890,
    stock: 6,
    condition: 'refurbished',
    sold: 22,
    daysAgo: 70,
    shortFr: 'PC professionnel reconditionné, idéal pour la bureautique.',
    shortAr: 'حاسوب مهني مجدَّد، مثالي للأعمال المكتبية.',
    specs: {
      cpu: 'Intel Core i5-8350U',
      cpu_generation: '8e génération',
      ram_size: '8 Go',
      ram_type: 'DDR4',
      ssd: '256 Go',
      gpu: 'Intel UHD 620',
      screen_size: '14"',
      resolution: '1920 × 1080 (Full HD)',
      os: 'Windows 10 Pro',
      battery: 'Bon état',
    },
  },
  {
    slug: 'zentro-thinkline-e15-occasion',
    fr: 'Zentro ThinkLine E15 — Occasion',
    ar: 'زينترو ثينك لاين E15 — مستعمل',
    cat: 'cat-laptops',
    brand: 'br-zentro',
    art: 'laptop',
    price: 3190,
    stock: 2,
    condition: 'used',
    sold: 9,
    daysAgo: 90,
    shortFr: 'PC portable d’occasion contrôlé, bon rapport qualité-prix.',
    shortAr: 'حاسوب محمول مستعمل ومفحوص، بثمن مناسب.',
    specs: {
      cpu: 'Intel Core i5-7200U',
      cpu_generation: '7e génération',
      ram_size: '8 Go',
      ram_type: 'DDR4',
      ssd: '256 Go',
      screen_size: '15,6"',
      resolution: '1366 × 768 (HD)',
      os: 'Windows 10 Pro',
      battery: 'État moyen',
    },
  },
  {
    slug: 'lumina-air-13',
    fr: 'Lumina Air 13 — Ryzen 5',
    ar: 'لومينا إير 13 — رايزن 5',
    cat: 'cat-laptops',
    brand: 'br-lumina',
    art: 'laptop',
    price: 5790,
    stock: 0,
    onOrder: true,
    isNew: true,
    daysAgo: 3,
    shortFr: 'Compact et élégant, parfait pour les étudiants.',
    shortAr: 'صغير وأنيق، مثالي للطلبة.',
    specs: {
      cpu: 'AMD Ryzen 5 7530U',
      cpu_generation: 'Ryzen 7000',
      ram_size: '16 Go',
      ram_type: 'DDR4',
      ssd: '512 Go NVMe',
      gpu: 'AMD Radeon',
      screen_size: '13,3"',
      resolution: '1920 × 1080 (Full HD)',
      os: 'Windows 11 Famille',
    },
  },
  // Gaming
  {
    slug: 'arcwave-raptor-rtx4060',
    fr: 'Arcwave Raptor 16 — RTX 4060',
    ar: 'أركويف رابتور 16 — RTX 4060',
    cat: 'cat-gaming',
    brand: 'br-arcwave',
    art: 'gaming',
    price: 14990,
    promo: 13990,
    stock: 3,
    featured: true,
    sold: 5,
    daysAgo: 25,
    shortFr: 'PC portable gaming 16" 165 Hz pour jouer en haute qualité.',
    shortAr: 'حاسوب ألعاب محمول 16 بوصة 165 هرتز للعب بجودة عالية.',
    warrantyFr: W_FR,
    warrantyAr: W_AR,
    specs: {
      cpu: 'Intel Core i7-13650HX',
      cpu_generation: '13e génération',
      ram_size: '16 Go',
      ram_type: 'DDR5',
      ssd: '1 To NVMe',
      gpu: 'NVIDIA GeForce RTX 4060 8 Go',
      screen_size: '16"',
      resolution: '2560 × 1600 (QHD+)',
      refresh_rate: '165 Hz',
      os: 'Windows 11 Famille',
    },
  },
  {
    slug: 'arcwave-titan-tour-rtx4070',
    fr: 'Arcwave Titan — Tour gaming RTX 4070',
    ar: 'أركويف تيتان — برج ألعاب RTX 4070',
    cat: 'cat-gaming',
    brand: 'br-arcwave',
    art: 'desktop',
    price: 19990,
    stock: 2,
    featured: true,
    isNew: true,
    sold: 2,
    daysAgo: 8,
    shortFr: 'Tour gaming puissante, refroidissement liquide et éclairage RGB.',
    shortAr: 'برج ألعاب قوي بتبريد سائل وإضاءة RGB.',
    specs: {
      cpu: 'AMD Ryzen 7 7800X3D',
      ram_size: '32 Go',
      ram_type: 'DDR5',
      ssd: '2 To NVMe',
      gpu: 'NVIDIA GeForce RTX 4070 12 Go',
      os: 'Windows 11 Famille',
    },
  },
  {
    slug: 'arcwave-nova-rtx3050',
    fr: 'Arcwave Nova 15 — RTX 3050',
    ar: 'أركويف نوفا 15 — RTX 3050',
    cat: 'cat-gaming',
    brand: 'br-arcwave',
    art: 'gaming',
    price: 9990,
    stock: 5,
    sold: 11,
    daysAgo: 55,
    shortFr: 'Entrée de gamme gaming, 144 Hz.',
    shortAr: 'حاسوب ألعاب للمبتدئين بشاشة 144 هرتز.',
    specs: {
      cpu: 'Intel Core i5-12450H',
      cpu_generation: '12e génération',
      ram_size: '16 Go',
      ram_type: 'DDR4',
      ssd: '512 Go NVMe',
      gpu: 'NVIDIA GeForce RTX 3050 4 Go',
      screen_size: '15,6"',
      resolution: '1920 × 1080 (Full HD)',
      refresh_rate: '144 Hz',
      os: 'Windows 11 Famille',
    },
  },
  // Desktops
  {
    slug: 'kestrel-office-mini',
    fr: 'Kestrel Office Mini PC — Core i3',
    ar: 'كيستريل أوفيس ميني — كور i3',
    cat: 'cat-desktops',
    brand: 'br-kestrel',
    art: 'desktop',
    price: 3490,
    stock: 7,
    sold: 8,
    daysAgo: 45,
    shortFr: 'Mini PC compact et silencieux pour le bureau.',
    shortAr: 'حاسوب صغير وهادئ للمكتب.',
    specs: {
      cpu: 'Intel Core i3-12100',
      cpu_generation: '12e génération',
      ram_size: '8 Go',
      ram_type: 'DDR4',
      ssd: '256 Go',
      os: 'Windows 11 Pro',
    },
  },
  {
    slug: 'kestrel-workstation-i7',
    fr: 'Kestrel Workstation — Core i7',
    ar: 'كيستريل ووركستيشن — كور i7',
    cat: 'cat-desktops',
    brand: 'br-kestrel',
    art: 'desktop',
    price: null,
    stock: 1,
    daysAgo: 30,
    shortFr: 'Station de travail configurable selon vos besoins — prix sur demande.',
    shortAr: 'محطة عمل قابلة للتخصيص حسب حاجتك — السعر عند الطلب.',
    specs: {
      cpu: 'Intel Core i7-14700',
      ram_size: '32 Go',
      ram_type: 'DDR5',
      ssd: '1 To NVMe',
      hdd: '2 To',
      gpu: 'NVIDIA RTX A2000',
      os: 'Windows 11 Pro',
    },
  },
  // Components
  {
    slug: 'voltara-x7-processeur',
    fr: 'Processeur Voltara X7 8 cœurs',
    ar: 'معالج فولتارا X7 بـ 8 أنوية',
    cat: 'cat-cpu',
    brand: 'br-voltara',
    art: 'cpu',
    price: 2890,
    stock: 6,
    sold: 4,
    daysAgo: 35,
    shortFr: 'Processeur 8 cœurs / 16 threads pour gaming et création.',
    shortAr: 'معالج 8 أنوية / 16 خيطاً للألعاب والإبداع.',
    specs: { model: 'X7-8800', interface: 'Socket AM5', speed: '4,2 – 5,0 GHz' },
  },
  {
    slug: 'arcwave-rtx-4060-ti',
    fr: 'Carte graphique Arcwave RTX 4060 Ti 8 Go',
    ar: 'بطاقة رسومات أركويف RTX 4060 Ti 8 جيجا',
    cat: 'cat-gpu',
    brand: 'br-arcwave',
    art: 'gpu',
    price: 5490,
    promo: 4990,
    stock: 3,
    featured: true,
    sold: 3,
    daysAgo: 15,
    shortFr: 'Carte graphique double ventilateur, ray tracing et DLSS.',
    shortAr: 'بطاقة رسومات بمروحتين، تتبع الأشعة و DLSS.',
    specs: { model: 'RTX 4060 Ti Dual', capacity: '8 Go GDDR6', interface: 'PCIe 4.0', speed: '2535 MHz' },
  },
  {
    slug: 'kestrel-b650-carte-mere',
    fr: 'Carte mère Kestrel B650 ATX',
    ar: 'لوحة أم كيستريل B650 ATX',
    cat: 'cat-motherboards',
    brand: 'br-kestrel',
    art: 'motherboard',
    price: 1890,
    stock: 4,
    daysAgo: 50,
    shortFr: 'Carte mère ATX pour processeurs AM5, Wi-Fi intégré.',
    shortAr: 'لوحة أم ATX لمعالجات AM5 مع Wi-Fi مدمج.',
    specs: { model: 'B650 Pro', interface: 'Socket AM5', form_factor: 'ATX' },
  },
  {
    slug: 'nexo-ram-ddr4-16go',
    fr: 'Mémoire RAM Nexo DDR4 16 Go 3200 MHz',
    ar: 'ذاكرة RAM نيكسو DDR4 16 جيجا 3200 ميغاهرتز',
    cat: 'cat-ram',
    brand: 'br-nexo',
    art: 'ram',
    price: 490,
    stock: 25,
    sold: 38,
    daysAgo: 80,
    shortFr: 'Barrette DDR4 pour PC de bureau.',
    shortAr: 'شريحة DDR4 للحواسيب المكتبية.',
    specs: { capacity: '16 Go', interface: 'DDR4', speed: '3200 MHz', form_factor: 'DIMM' },
  },
  {
    slug: 'nexo-ram-ddr4-8go-sodimm',
    fr: 'Mémoire RAM Nexo DDR4 8 Go SO-DIMM',
    ar: 'ذاكرة RAM نيكسو DDR4 8 جيجا SO-DIMM',
    cat: 'cat-ram',
    brand: 'br-nexo',
    art: 'ram',
    price: 290,
    stock: 2,
    sold: 27,
    daysAgo: 85,
    shortFr: 'Barrette pour PC portable, upgrade rapide.',
    shortAr: 'شريحة للحاسوب المحمول، ترقية سريعة.',
    specs: { capacity: '8 Go', interface: 'DDR4', speed: '3200 MHz', form_factor: 'SO-DIMM' },
  },
  {
    slug: 'nexo-ssd-nvme-1to',
    fr: 'SSD Nexo NVMe 1 To',
    ar: 'قرص SSD نيكسو NVMe 1 تيرا',
    cat: 'cat-storage',
    brand: 'br-nexo',
    art: 'ssd',
    price: 790,
    promo: 690,
    stock: 14,
    featured: true,
    sold: 31,
    daysAgo: 20,
    shortFr: 'SSD M.2 NVMe ultra-rapide jusqu’à 3500 Mo/s.',
    shortAr: 'قرص M.2 NVMe فائق السرعة حتى 3500 ميغابايت/ث.',
    specs: { capacity: '1 To', interface: 'M.2 NVMe PCIe 3.0', speed: '3500 Mo/s' },
  },
  {
    slug: 'nexo-ssd-sata-512',
    fr: 'SSD Nexo SATA 512 Go',
    ar: 'قرص SSD نيكسو SATA 512 جيجا',
    cat: 'cat-storage',
    brand: 'br-nexo',
    art: 'ssd',
    price: 420,
    stock: 0,
    sold: 19,
    daysAgo: 95,
    shortFr: 'SSD 2,5" SATA pour redonner vie à un ancien PC.',
    shortAr: 'قرص SSD 2.5 بوصة SATA لإحياء حاسوب قديم.',
    specs: { capacity: '512 Go', interface: 'SATA III', speed: '550 Mo/s', form_factor: '2,5"' },
  },
  // Screens
  {
    slug: 'lumina-27-qhd-165',
    fr: 'Écran Lumina 27" QHD 165 Hz',
    ar: 'شاشة لومينا 27 بوصة QHD 165 هرتز',
    cat: 'cat-screens',
    brand: 'br-lumina',
    art: 'monitor',
    price: 2990,
    stock: 5,
    isNew: true,
    sold: 3,
    daysAgo: 5,
    shortFr: 'Écran gaming IPS 27" fluide et précis.',
    shortAr: 'شاشة ألعاب IPS بحجم 27 بوصة سلسة ودقيقة.',
    specs: {
      screen_size: '27"',
      resolution: '2560 × 1440 (QHD)',
      refresh_rate: '165 Hz',
      panel: 'IPS',
      ports: 'HDMI 2.0, DisplayPort 1.4',
    },
  },
  {
    slug: 'lumina-24-fhd',
    fr: 'Écran Lumina 24" Full HD',
    ar: 'شاشة لومينا 24 بوصة Full HD',
    cat: 'cat-screens',
    brand: 'br-lumina',
    art: 'monitor',
    price: 1290,
    stock: 9,
    sold: 12,
    daysAgo: 60,
    shortFr: 'Écran bureautique 24" aux bords fins.',
    shortAr: 'شاشة مكتبية 24 بوصة بحواف رفيعة.',
    specs: {
      screen_size: '24"',
      resolution: '1920 × 1080 (Full HD)',
      refresh_rate: '75 Hz',
      panel: 'IPS',
      ports: 'HDMI, VGA',
    },
  },
  // Chargers
  {
    slug: 'voltara-chargeur-65w-usbc',
    fr: 'Chargeur Voltara USB-C 65 W',
    ar: 'شاحن فولتارا USB-C بقدرة 65 واط',
    cat: 'cat-chargers',
    brand: 'br-voltara',
    art: 'charger',
    price: 249,
    stock: 30,
    sold: 44,
    featured: true,
    daysAgo: 28,
    shortFr: 'Chargeur universel USB-C Power Delivery pour PC portables.',
    shortAr: 'شاحن عالمي USB-C Power Delivery للحواسيب المحمولة.',
    specs: {
      voltage: '5–20 V',
      amperage: '3,25 A',
      wattage: '65 W',
      connector: 'USB-C',
      compatibility: 'PC portables USB-C PD (multimarques)',
    },
  },
  {
    slug: 'voltara-adaptateur-90w-74mm',
    fr: 'Adaptateur secteur Voltara 90 W — 7,4 mm',
    ar: 'محول طاقة فولتارا 90 واط — 7.4 ملم',
    cat: 'cat-chargers',
    brand: 'br-voltara',
    art: 'charger',
    price: 199,
    stock: 12,
    sold: 26,
    daysAgo: 65,
    shortFr: 'Chargeur compatible avec de nombreux PC portables à connecteur 7,4 mm.',
    shortAr: 'شاحن متوافق مع العديد من الحواسيب بموصل 7.4 ملم.',
    specs: {
      voltage: '19,5 V',
      amperage: '4,62 A',
      wattage: '90 W',
      connector: '7,4 × 5,0 mm',
      compatibility: 'Modèles à connecteur 7,4 mm',
    },
  },
  {
    slug: 'voltara-adaptateur-45w-45mm',
    fr: 'Adaptateur secteur Voltara 45 W — 4,5 mm',
    ar: 'محول طاقة فولتارا 45 واط — 4.5 ملم',
    cat: 'cat-chargers',
    brand: 'br-voltara',
    art: 'charger',
    price: 179,
    stock: 3,
    sold: 17,
    daysAgo: 75,
    shortFr: 'Chargeur fin pour ultraportables à connecteur 4,5 mm.',
    shortAr: 'شاحن رفيع للحواسيب الخفيفة بموصل 4.5 ملم.',
    specs: {
      voltage: '19,5 V',
      amperage: '2,31 A',
      wattage: '45 W',
      connector: '4,5 × 3,0 mm',
      compatibility: 'Modèles à connecteur 4,5 mm',
    },
  },
  // Input / audio / accessories / network
  {
    slug: 'nexo-combo-clavier-souris',
    fr: 'Combo clavier + souris sans fil Nexo',
    ar: 'مجموعة لوحة مفاتيح وفأرة لاسلكية نيكسو',
    cat: 'cat-input',
    brand: 'br-nexo',
    art: 'keyboard',
    price: 279,
    promo: 229,
    stock: 18,
    sold: 29,
    daysAgo: 33,
    shortFr: 'Clavier AZERTY silencieux et souris ergonomique sans fil.',
    shortAr: 'لوحة مفاتيح AZERTY هادئة وفأرة لاسلكية مريحة.',
    specs: { model: 'Combo W200', color: 'Noir' },
  },
  {
    slug: 'nexo-souris-gaming',
    fr: 'Souris gaming Nexo RGB 12 000 DPI',
    ar: 'فأرة ألعاب نيكسو RGB بدقة 12000 DPI',
    cat: 'cat-input',
    brand: 'br-nexo',
    art: 'mouse',
    price: 199,
    stock: 15,
    isNew: true,
    sold: 7,
    daysAgo: 4,
    shortFr: 'Souris précise et légère, 6 boutons programmables.',
    shortAr: 'فأرة دقيقة وخفيفة بـ 6 أزرار قابلة للبرمجة.',
    specs: { model: 'G12', color: 'Noir' },
  },
  {
    slug: 'nexo-casque-gaming',
    fr: 'Casque gaming Nexo 7.1',
    ar: 'سماعة ألعاب نيكسو 7.1',
    cat: 'cat-audio',
    brand: 'br-nexo',
    art: 'headset',
    price: 349,
    stock: 8,
    sold: 10,
    daysAgo: 42,
    shortFr: 'Son surround virtuel 7.1 et micro antibruit.',
    shortAr: 'صوت محيطي افتراضي 7.1 وميكروفون مانع للضجيج.',
    specs: { model: 'H71', color: 'Noir / Bleu' },
  },
  {
    slug: 'nexo-hub-usbc-7en1',
    fr: 'Hub USB-C 7-en-1 Nexo',
    ar: 'موزع USB-C سبعة في واحد نيكسو',
    cat: 'cat-accessories',
    brand: 'br-nexo',
    art: 'cable',
    price: 259,
    stock: 11,
    sold: 9,
    daysAgo: 22,
    shortFr: 'HDMI 4K, USB 3.0, lecteur SD et charge 100 W.',
    shortAr: 'HDMI 4K و USB 3.0 وقارئ SD وشحن 100 واط.',
    specs: { model: 'Hub 7-1', color: 'Gris' },
  },
  {
    slug: 'nexo-routeur-wifi6',
    fr: 'Routeur Wi-Fi 6 Nexo AX1800',
    ar: 'موجه Wi-Fi 6 نيكسو AX1800',
    cat: 'cat-network',
    brand: 'br-nexo',
    art: 'router',
    price: 599,
    stock: 6,
    daysAgo: 38,
    shortFr: 'Wi-Fi 6 double bande pour une couverture stable.',
    shortAr: 'Wi-Fi 6 ثنائي النطاق لتغطية مستقرة.',
    specs: { model: 'AX1800', color: 'Blanc' },
  },
  // Security / electrical
  {
    slug: 'sentrix-camera-ip-4mp',
    fr: 'Caméra IP Sentrix 4 MP extérieure',
    ar: 'كاميرا IP سنتريكس 4 ميغابكسل خارجية',
    cat: 'cat-cameras',
    brand: 'br-sentrix',
    art: 'camera',
    price: 690,
    stock: 10,
    featured: true,
    sold: 16,
    daysAgo: 18,
    shortFr: 'Caméra étanche avec vision nocturne et détection de mouvement.',
    shortAr: 'كاميرا مقاومة للماء برؤية ليلية وكشف الحركة.',
    specs: {
      resolution: '4 MP',
      night_vision: 'Infrarouge 30 m',
      connectivity: 'PoE',
      storage: 'Carte micro-SD / NVR',
      weatherproof: 'IP67',
    },
  },
  {
    slug: 'sentrix-kit-4-cameras',
    fr: 'Kit Sentrix 4 caméras + enregistreur',
    ar: 'مجموعة سنتريكس 4 كاميرات + مسجل',
    cat: 'cat-cameras',
    brand: 'br-sentrix',
    art: 'camera',
    price: 2990,
    promo: 2690,
    stock: 4,
    sold: 6,
    daysAgo: 12,
    shortFr: 'Kit complet de vidéosurveillance, installation possible.',
    shortAr: 'مجموعة مراقبة كاملة، مع إمكانية التركيب.',
    specs: {
      resolution: '2 MP',
      night_vision: 'Infrarouge 20 m',
      connectivity: 'Filaire',
      storage: 'NVR 1 To',
      weatherproof: 'IP66',
    },
  },
  {
    slug: 'sentrix-camera-wifi-interieure',
    fr: 'Caméra Wi-Fi Sentrix intérieure 360°',
    ar: 'كاميرا Wi-Fi سنتريكس داخلية 360 درجة',
    cat: 'cat-cameras',
    brand: 'br-sentrix',
    art: 'camera',
    price: 349,
    stock: 0,
    sold: 21,
    daysAgo: 58,
    shortFr: 'Caméra motorisée avec application mobile et audio bidirectionnel.',
    shortAr: 'كاميرا متحركة مع تطبيق هاتف وصوت ثنائي الاتجاه.',
    specs: {
      resolution: '3 MP',
      night_vision: 'Oui',
      connectivity: 'Wi-Fi',
      storage: 'Carte micro-SD',
      weatherproof: 'Non',
    },
  },
  {
    slug: 'sentrix-alarme-sans-fil',
    fr: 'Kit alarme sans fil Sentrix',
    ar: 'مجموعة إنذار لاسلكية سنتريكس',
    cat: 'cat-alarms',
    brand: 'br-sentrix',
    art: 'alarm',
    price: 1490,
    stock: 5,
    isNew: true,
    daysAgo: 7,
    shortFr: 'Centrale, détecteurs de mouvement et d’ouverture, sirène.',
    shortAr: 'وحدة مركزية، كاشفات الحركة والفتح، صفارة إنذار.',
    specs: { connectivity: 'Wi-Fi + GSM', storage: '—' },
  },
  {
    slug: 'voltara-multiprise-parafoudre',
    fr: 'Multiprise parafoudre Voltara 6 prises',
    ar: 'مقبس متعدد فولتارا بحماية من الصواعق 6 منافذ',
    cat: 'cat-electric',
    brand: 'br-voltara',
    art: 'electric',
    price: 149,
    stock: 20,
    sold: 13,
    daysAgo: 48,
    shortFr: 'Protection de vos appareils contre les surtensions.',
    shortAr: 'حماية أجهزتك من ارتفاع الجهد.',
    specs: { model: 'MP6', color: 'Blanc' },
  },
]

export const DEMO_PRODUCTS: AdminProduct[] = DEMO_PRODUCT_DEFS.map(makeProduct)

export const DEMO_ZONES: DeliveryZone[] = [
  {
    id: 'zone-settat',
    city: { fr: 'Settat', ar: 'سطات' },
    fee: 20,
    freeThreshold: 1000,
    estimatedDelay: { fr: '24 h (démo)', ar: '24 ساعة (تجريبي)' },
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'zone-berrechid',
    city: { fr: 'Berrechid', ar: 'برشيد' },
    fee: 30,
    freeThreshold: null,
    estimatedDelay: { fr: '24–48 h (démo)', ar: '24–48 ساعة (تجريبي)' },
    isActive: true,
    sortOrder: 20,
  },
  {
    id: 'zone-casablanca',
    city: { fr: 'Casablanca', ar: 'الدار البيضاء' },
    fee: 40,
    freeThreshold: null,
    estimatedDelay: { fr: '48 h (démo)', ar: '48 ساعة (تجريبي)' },
    isActive: true,
    sortOrder: 30,
  },
  {
    id: 'zone-other',
    city: { fr: 'Autres villes du Maroc', ar: 'مدن مغربية أخرى' },
    fee: 50,
    freeThreshold: null,
    estimatedDelay: { fr: '2–4 jours (démo)', ar: '2–4 أيام (تجريبي)' },
    isActive: true,
    sortOrder: 40,
  },
]

const FIRST_NAMES = [
  'Client démo A',
  'Client démo B',
  'Client démo C',
  'Client démo D',
  'Client démo E',
  'Client démo F',
]
const CITIES = ['Settat', 'Berrechid', 'Casablanca', 'Settat', 'Settat', 'Autres villes du Maroc']
const STATUSES: OrderStatus[] = [
  'delivered',
  'delivered',
  'pending',
  'confirmed',
  'delivered',
  'cancelled',
  'preparing',
  'delivered',
  'pending',
  'out_for_delivery',
  'delivered',
  'returned',
  'delivered',
  'shipped',
]

function demoOrders(): Order[] {
  const purchasable = DEMO_PRODUCTS.filter((p) => p.price != null && p.stock > 0)
  return Array.from({ length: 28 }, (_, i) => {
    const status = STATUSES[i % STATUSES.length] as OrderStatus
    const lines = [purchasable[(i * 3) % purchasable.length], purchasable[(i * 5 + 2) % purchasable.length]]
      .filter((p, idx, arr): p is AdminProduct => !!p && arr.findIndex((x) => x?.id === p.id) === idx)
      .slice(0, (i % 2) + 1)
    const items = lines.map((p, j) => {
      const unitPrice = p.promoPrice ?? (p.price as number)
      const quantity = (i + j) % 3 === 0 ? 2 : 1
      return {
        id: `oi-${i}-${j}`,
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        unitPrice,
        quantity,
        lineTotal: unitPrice * quantity,
        imageUrl: p.images[0]?.url ?? null,
      }
    })
    const subtotal = items.reduce((s, it) => s + it.lineTotal, 0)
    const pickup = i % 4 === 0
    const deliveryFee = pickup
      ? 0
      : subtotal >= 1000 && CITIES[i % CITIES.length] === 'Settat'
        ? 0
        : 20 + (i % 3) * 10
    const created = iso(i * 1.05 + 0.2)
    const source = i % 3 === 0 ? 'whatsapp' : 'website'
    return {
      id: `order-demo-${i}`,
      reference: `EW-DEMO-${String(1000 + i)}`,
      source,
      status,
      customerName: FIRST_NAMES[i % FIRST_NAMES.length] as string,
      customerPhone: `+2126000000${String(i).padStart(2, '0')}`,
      city: CITIES[i % CITIES.length] as string,
      deliveryZoneId: pickup ? null : 'zone-settat',
      address: pickup ? null : 'Adresse fictive de démonstration',
      notes: null,
      deliveryMethod: pickup ? 'store_pickup' : 'home_delivery',
      paymentMethod: pickup ? 'pay_in_store' : 'cash_on_delivery',
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      internalNotes: null,
      stockDeducted: ['confirmed', 'preparing', 'shipped', 'out_for_delivery', 'delivered'].includes(status),
      locale: 'fr',
      history: [
        {
          id: `h-${i}-0`,
          fromStatus: null,
          toStatus: 'pending',
          note: null,
          changedBy: null,
          createdAt: created,
        },
        ...(status !== 'pending'
          ? [
              {
                id: `h-${i}-1`,
                fromStatus: 'pending' as OrderStatus,
                toStatus: status,
                note: null,
                changedBy: 'demo@electrowadia.local',
                createdAt: created,
              },
            ]
          : []),
      ],
      createdAt: created,
      updatedAt: created,
    } satisfies Order
  })
}

function demoRequests(): ServiceRequest[] {
  const data: [ServiceRequest['kind'], string, string, string, ServiceRequest['status']][] = [
    ['repair', 'svc-screen', 'PC portable', 'Écran fissuré (demande fictive)', 'new'],
    ['repair', 'svc-upgrade', 'PC portable', 'PC lent, upgrade SSD souhaité (demande fictive)', 'quoted'],
    [
      'installation',
      'svc-cctv',
      'Caméras — commerce',
      '4 caméras pour un magasin (demande fictive)',
      'in_review',
    ],
    ['repair', 'svc-battery', 'PC portable', 'Batterie ne charge plus (demande fictive)', 'completed'],
    ['electrical', 'svc-electric', 'Installation électrique', 'Ajout de prises (demande fictive)', 'new'],
  ]
  return data.map(([kind, serviceId, deviceType, description, status], i) => ({
    id: `sr-demo-${i}`,
    reference: `SR-DEMO-${100 + i}`,
    trackingToken: `demo-token-${i}-xxxxxxxxxxxxxxxx`,
    kind,
    serviceId,
    customerName: `Client démo ${String.fromCharCode(71 + i)}`,
    customerPhone: `+2127000000${String(i).padStart(2, '0')}`,
    deviceType,
    brandModel: kind === 'repair' ? 'Modèle fictif' : null,
    description,
    channel: i % 2 ? 'whatsapp' : 'website',
    status,
    internalNotes: null,
    locale: 'fr',
    createdAt: iso(i * 2 + 0.5),
    updatedAt: iso(i * 2 + 0.5),
  }))
}

export interface DemoDatabase {
  version: number
  settings: SiteSettings
  categories: typeof INITIAL_CATEGORIES
  brands: Brand[]
  products: AdminProduct[]
  banners: typeof INITIAL_BANNERS
  homeSections: typeof INITIAL_HOME_SECTIONS
  services: typeof INITIAL_SERVICES
  pages: typeof INITIAL_PAGES
  zones: DeliveryZone[]
  paymentMethods: typeof INITIAL_PAYMENT_METHODS
  orders: Order[]
  serviceRequests: ServiceRequest[]
  movements: InventoryMovement[]
  media: MediaAsset[]
  audit: AuditLog[]
  orderSeq: number
  requestSeq: number
  idempotency: Record<string, string>
  rateLimit: number[]
}

export const DEMO_DB_VERSION = 3

export function createDemoDatabase(): DemoDatabase {
  const clone = <T>(v: T): T => structuredClone(v)
  return {
    version: DEMO_DB_VERSION,
    settings: clone(DEFAULT_SETTINGS),
    categories: clone(INITIAL_CATEGORIES),
    brands: clone(DEMO_BRANDS),
    products: clone(DEMO_PRODUCTS),
    banners: clone(INITIAL_BANNERS),
    homeSections: clone(INITIAL_HOME_SECTIONS),
    services: clone(INITIAL_SERVICES),
    pages: clone(INITIAL_PAGES),
    zones: clone(DEMO_ZONES),
    paymentMethods: clone(INITIAL_PAYMENT_METHODS),
    orders: demoOrders(),
    serviceRequests: demoRequests(),
    movements: [],
    media: [],
    audit: [
      {
        id: 'a-1',
        actorEmail: 'demo@electrowadia.local',
        action: 'settings.update',
        entity: 'site_settings',
        entityId: null,
        details: null,
        createdAt: iso(0.1),
      },
      {
        id: 'a-2',
        actorEmail: 'demo@electrowadia.local',
        action: 'product.update',
        entity: 'products',
        entityId: 'p-orbix-probook-15-i5',
        details: null,
        createdAt: iso(0.6),
      },
    ],
    orderSeq: 1,
    requestSeq: 1,
    idempotency: {},
    rateLimit: [],
  }
}
