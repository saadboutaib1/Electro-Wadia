#!/usr/bin/env node
/**
 * Post-build SEO & hosting step (runs after `vite build`):
 *  1. Prerenders static HTML *metadata* (title, description, canonical, Open Graph,
 *     JSON-LD + a crawlable text summary) for public routes, categories and products.
 *     React replaces the summary on load; crawlers without JS still see real content.
 *  2. Generates sitemap.xml and robots.txt.
 *  3. Stamps the service worker with a build id.
 *  4. Writes Cloudflare Pages `_headers` (security headers + CSP with the inline-script hash).
 *
 * Products/categories are fetched from Supabase with the PUBLIC anon key (RLS applies).
 * In demo mode, fictional products are never prerendered nor listed in the sitemap.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const env = { ...loadEnv('production', root, 'VITE_'), ...process.env }
const SITE = (env.VITE_SITE_URL || 'https://electro-wadia.pages.dev').replace(/\/$/, '')
const SB_URL = env.VITE_SUPABASE_URL?.trim()
const SB_KEY = env.VITE_SUPABASE_ANON_KEY?.trim()
const useSupabase = env.VITE_DATA_MODE !== 'demo' && SB_URL && SB_KEY

const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const jsonLd = (obj) =>
  `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`

const BUSINESS = 'ELECTRO WADIA'
const DEFAULT_DESC =
  "Vente d'ordinateurs portables, PC gaming, composants et accessoires, réparation informatique, caméras de surveillance et alarmes à Settat. Paiement à la livraison, commande via WhatsApp."

const STATIC_PAGES = [
  {
    path: '/',
    title: 'ELECTRO WADIA — Informatique, réparation et installation à Settat',
    desc: DEFAULT_DESC,
    h1: 'ELECTRO WADIA — Vente • Réparation • Installation',
    priority: '1.0',
  },
  {
    path: '/boutique',
    title: 'Boutique',
    desc: 'Ordinateurs portables, PC de bureau, PC gaming, composants, accessoires et équipements de sécurité à Settat.',
    priority: '0.9',
  },
  {
    path: '/promotions',
    title: 'Promotions',
    desc: 'Toutes les offres en cours chez ELECTRO WADIA à Settat.',
    priority: '0.8',
  },
  {
    path: '/nouveautes',
    title: 'Nouveautés',
    desc: 'Les derniers produits arrivés chez ELECTRO WADIA.',
    priority: '0.7',
  },
  {
    path: '/services/reparation',
    title: 'Réparation & maintenance informatique à Settat',
    desc: 'Diagnostic, réparation et mise à niveau de PC portables, PC de bureau et PC gaming à Settat. Devis via formulaire ou WhatsApp.',
    priority: '0.9',
  },
  {
    path: '/services/installation',
    title: 'Caméras de surveillance, alarmes & électricité à Settat',
    desc: "Installation de caméras de surveillance, systèmes d'alarme et services d'électricité générale à Settat.",
    priority: '0.9',
  },
  {
    path: '/devis',
    title: 'Demander un devis',
    desc: 'Demandez un devis de réparation, d’installation ou d’électricité à ELECTRO WADIA.',
    priority: '0.6',
  },
  {
    path: '/contact',
    title: 'Contact',
    desc: 'ELECTRO WADIA — Al Akouas, côté Habibi, Settat. Tél. 06 20 02 22 13 · 07 62 59 87 42.',
    priority: '0.7',
  },
  {
    path: '/a-propos',
    title: 'À propos',
    desc: "ELECTRO WADIA, magasin d'informatique et d'électronique à Settat.",
    priority: '0.5',
  },
  {
    path: '/faq',
    title: 'Questions fréquentes',
    desc: 'Commandes, paiement à la livraison, retrait en magasin et réparation : vos questions.',
    priority: '0.5',
  },
  {
    path: '/livraison',
    title: 'Livraison',
    desc: 'Livraison à domicile ou retrait en magasin à Settat.',
    priority: '0.4',
  },
  {
    path: '/retours-garantie',
    title: 'Retours & garantie',
    desc: 'Conditions de retour et de garantie.',
    priority: '0.3',
  },
  {
    path: '/conditions-generales',
    title: 'Conditions générales de vente',
    desc: 'Conditions générales de vente ELECTRO WADIA.',
    priority: '0.3',
  },
  {
    path: '/confidentialite',
    title: 'Politique de confidentialité',
    desc: 'Protection de vos données personnelles.',
    priority: '0.3',
  },
]

async function sb(path, init) {
  const res = await fetch(`${SB_URL}${path}`, {
    ...init,
    headers: {
      apikey: SB_KEY,
      Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  })
  if (!res.ok) throw new Error(`${path} → ${res.status}`)
  return res.json()
}

async function fetchCatalog() {
  if (!useSupabase) return { categories: [], products: [] }
  try {
    const categories = await sb(
      '/rest/v1/categories?select=slug,name_fr,description_fr,updated_at&order=sort_order',
    )
    const products = []
    for (let page = 1; page <= 50; page++) {
      const res = await sb('/rest/v1/rpc/search_products', {
        method: 'POST',
        body: JSON.stringify({ params: { page, pageSize: 60 } }),
      })
      products.push(...res.items.filter((p) => !p.isDemo))
      if (page >= res.pageCount) break
    }
    return { categories, products }
  } catch (err) {
    console.warn(`⚠ Could not fetch catalog for prerendering (${err.message}). Static pages only.`)
    return { categories: [], products: [] }
  }
}

function pageHtml(template, { path, title, desc, h1, image, type = 'website', ld = [] }) {
  const fullTitle = path === '/' ? title : `${title} | ${BUSINESS}`
  const url = `${SITE}${path === '/' ? '' : path}`
  const og = image && /^https?:/.test(image) ? image : `${SITE}/og-image.png`
  const head = [
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(fullTitle)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    ...ld.map(jsonLd),
  ]
    // Marked so the app can remove them once React renders its own (no duplicates).
    .map((tag) => tag.replace(/^<(link|meta|script)/, '<$1 data-prerender'))
    .join('\n    ')
  return template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(fullTitle)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/, `<meta name="description" content="${esc(desc)}" />`)
    .replace(
      /<meta property="og:image" content="[^"]*" \/>/,
      `<meta property="og:image" content="${esc(og)}" />`,
    )
    .replace('<!--prerender-head-->', head)
    .replace(
      '<!--prerender-body-->',
      `<main style="padding:1rem;font-family:sans-serif"><h1>${esc(h1 ?? title)}</h1><p>${esc(desc)}</p></main>`,
    )
}

function write(path, html) {
  const dir = path === '/' ? dist : join(dist, path)
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, 'index.html'), html)
}

const localBusiness = {
  '@context': 'https://schema.org',
  '@type': 'ComputerStore',
  name: BUSINESS,
  slogan: 'Vente • Réparation • Installation',
  url: SITE,
  telephone: ['+212620022213', '+212762598742'],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Al Akouas, côté Habibi',
    addressLocality: 'Settat',
    addressCountry: 'MA',
  },
  paymentAccepted: 'Cash',
  currenciesAccepted: 'MAD',
}

async function main() {
  if (!existsSync(join(dist, 'index.html')))
    throw new Error('dist/index.html not found — run vite build first.')
  const template = readFileSync(join(dist, 'index.html'), 'utf8')
  const { categories, products } = await fetchCatalog()
  const urls = []

  for (const p of STATIC_PAGES) {
    write(p.path, pageHtml(template, { ...p, ld: p.path === '/' ? [localBusiness] : [] }))
    urls.push({ loc: p.path, priority: p.priority })
  }
  for (const c of categories) {
    const path = `/categorie/${c.slug}`
    write(
      path,
      pageHtml(template, {
        path,
        title: c.name_fr,
        desc: c.description_fr || `${c.name_fr} chez ELECTRO WADIA à Settat.`,
      }),
    )
    urls.push({ loc: path, priority: '0.8', lastmod: c.updated_at })
  }
  for (const p of products) {
    const path = `/produit/${p.slug}`
    const price =
      p.priceOnRequest || p.price == null
        ? null
        : p.promoPrice && p.promoPrice < p.price
          ? p.promoPrice
          : p.price
    const image = p.images?.[0]?.url
    const ld = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: p.name.fr,
      sku: p.sku,
      ...(image && /^https?:/.test(image) ? { image: [image] } : {}),
      ...(p.shortDescription?.fr ? { description: p.shortDescription.fr } : {}),
      ...(price != null
        ? {
            offers: {
              '@type': 'Offer',
              url: `${SITE}${path}`,
              priceCurrency: 'MAD',
              price,
              availability: `https://schema.org/${p.stock > 0 ? 'InStock' : 'OutOfStock'}`,
            },
          }
        : {}),
    }
    write(
      path,
      pageHtml(template, {
        path,
        title: p.seoTitle?.fr || p.name.fr,
        desc: p.seoDescription?.fr || p.shortDescription?.fr || p.name.fr,
        image,
        type: 'product',
        ld: [ld],
      }),
    )
    urls.push({ loc: path, priority: '0.7', lastmod: p.updatedAt })
  }

  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${esc(SITE + (u.loc === '/' ? '/' : u.loc))}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ''}<priority>${u.priority}</priority></url>`,
      )
      .join('\n')}\n</urlset>\n`,
  )
  writeFileSync(
    join(dist, 'robots.txt'),
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /panier\nDisallow: /commande\nDisallow: /favoris\nDisallow: /comparateur\nDisallow: /recherche\n\nSitemap: ${SITE}/sitemap.xml\n`,
  )

  // Service worker version stamp.
  const buildId = Date.now().toString(36)
  const swPath = join(dist, 'sw.js')
  writeFileSync(swPath, readFileSync(swPath, 'utf8').replace("'__BUILD_ID__'", JSON.stringify(buildId)))

  // CSP: hash every inline <script> without src (theme/lang pre-paint script).
  const hashes = [...template.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
    (m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`,
  )
  const sbOrigin = SB_URL ? new URL(SB_URL).origin : ''
  const sbWs = sbOrigin ? sbOrigin.replace(/^https/, 'wss') : ''
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${sbOrigin}`.trim(),
    "font-src 'self'",
    `connect-src 'self' ${sbOrigin} ${sbWs}`.trim(),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    'upgrade-insecure-requests',
  ].join('; ')
  writeFileSync(
    join(dist, '_headers'),
    `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
  Strict-Transport-Security: max-age=31536000; includeSubDomains

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache

/admin/*
  X-Robots-Tag: noindex, nofollow
  Cache-Control: no-store
`,
  )
  console.log(
    `✔ postbuild: ${urls.length} URLs (sitemap + prerendered metadata), SW ${buildId}, _headers with CSP${useSupabase ? '' : ' (demo/static mode: no catalog prerender)'}`,
  )
}

main().catch((err) => {
  console.error('✘ postbuild failed:', err)
  process.exit(1)
})
