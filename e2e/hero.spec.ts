import { readFile } from 'node:fs/promises'
import { expect, test, type Locator } from '@playwright/test'

const viewports = [
  [320, 640],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 900],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const

const copy = {
  fr: {
    eyebrow: 'Votre expert tech à Settat',
    heading: 'Votre expérience tech commence chez ELECTRO WADIA.',
    description:
      "Explorez notre sélection de produits informatiques et électroniques, découvrez nos solutions gaming et profitez de nos services de réparation, de maintenance et d'installation.",
    catalogue: 'Découvrir le catalogue',
    repair: 'Réparer mon PC',
    gaming: 'PC Gaming',
    collection: 'Découvrir la collection',
    photo: /Configuration PC gaming éclairée en bleu/,
    cash: 'Paiement à la livraison',
    pickup: 'Retrait en magasin',
  },
  ar: {
    eyebrow: 'خبراؤكم في التكنولوجيا بسطات',
    heading: 'تجربتكم التقنية تبدأ مع ELECTRO WADIA.',
    description:
      'اكتشفوا تشكيلتنا من المنتجات المعلوماتية والإلكترونية، وتعرفوا على حلولنا المخصصة للألعاب، واستفيدوا من خدمات الإصلاح والصيانة والتركيب.',
    catalogue: 'تصفح الكتالوج',
    repair: 'أصلح حاسوبي',
    gaming: 'حواسيب الألعاب',
    collection: 'اكتشف المجموعة',
    photo: /تجهيز ألعاب بإضاءة زرقاء/,
    cash: 'الدفع عند الاستلام',
    pickup: 'الاستلام من المتجر',
  },
}

async function box(locator: Locator) {
  await expect(locator).toBeVisible()
  return (await locator.boundingBox())!
}

for (const locale of ['fr', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`compact hero fits all required widths in ${locale}/${theme}`, async ({ page }, testInfo) => {
      const text = copy[locale]
      await page.setViewportSize({ width: 320, height: 640 })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto(`/?lang=${locale}`)
      const html = page.locator('html')
      await expect(html).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      if (theme === 'dark') await expect(html).toHaveClass(/\bdark\b/)
      else await expect(html).not.toHaveClass(/\bdark\b/)
      const hero = page.locator('.storefront-hero')
      const title = hero.getByRole('heading', { level: 1 })
      const description = hero.getByText(text.description, { exact: true })
      const brand = title.locator('bdi')
      const image = hero.getByRole('img', { name: text.photo })
      const reassurance = hero.getByRole('list')
      await expect(title).toHaveText(text.heading)
      await expect(description).toBeVisible()
      await expect(brand).toHaveText('ELECTRO WADIA')
      await expect(brand).toHaveAttribute('dir', 'ltr')
      await expect(brand).toHaveCSS('white-space', 'nowrap')
      await expect(brand).toHaveCSS('color', theme === 'dark' ? 'rgb(96, 165, 250)' : 'rgb(37, 99, 235)')
      for (const removed of [text.eyebrow, text.catalogue, text.repair, text.gaming, text.collection]) {
        await expect(hero.getByText(removed, { exact: true })).toHaveCount(0)
      }
      await expect(hero.getByText(text.cash, { exact: true })).toBeVisible()
      await expect(hero.getByText(text.pickup, { exact: true })).toBeVisible()
      await expect(reassurance.getByRole('listitem')).toHaveCount(2)
      await expect(reassurance.getByRole('listitem').first()).toHaveCSS(
        'background-color',
        theme === 'dark' ? 'rgb(16, 25, 38)' : 'rgb(255, 255, 255)',
      )
      await expect(hero.getByRole('link')).toHaveCount(0)
      await expect(hero.getByRole('button')).toHaveCount(0)
      await expect(hero).toHaveCSS(
        'background-color',
        theme === 'dark' ? 'rgb(8, 13, 22)' : 'rgb(245, 247, 251)',
      )
      await expect(image).toHaveAttribute('fetchpriority', 'high')
      await expect(image).not.toHaveAttribute('loading', 'lazy')
      await expect(image).toHaveCSS('object-fit', 'contain')
      await image.evaluate((img: HTMLImageElement) => img.decode())

      for (const [width, height] of viewports) {
        await page.setViewportSize({ width, height })
        const [heading, photo, heroBox, panel, paragraph, wordmark] = await Promise.all([
          box(title),
          box(image),
          box(hero),
          box(reassurance),
          box(description),
          box(brand),
        ])
        for (const element of [heading, photo, panel, paragraph, wordmark]) {
          expect(element.x).toBeGreaterThanOrEqual(0)
          expect(element.x + element.width).toBeLessThanOrEqual(width)
        }
        expect(paragraph.y).toBeGreaterThanOrEqual(heading.y + heading.height)
        expect(panel.y).toBeGreaterThanOrEqual(paragraph.y + paragraph.height)
        expect(await brand.evaluate((el) => el.getClientRects().length)).toBe(1)
        if (width === 320 || width === 1440) {
          await expect(reassurance).toHaveCSS('flex-direction', width === 320 ? 'column' : 'row')
          const first = await box(reassurance.getByRole('listitem').first())
          const second = await box(reassurance.getByRole('listitem').last())
          const gap =
            width === 320
              ? second.y - (first.y + first.height)
              : locale === 'ar'
                ? first.x - (second.x + second.width)
                : second.x - (first.x + first.width)
          expect(gap).toBeCloseTo(8, 0)
        }
        expect(Math.abs(photo.width / photo.height - 1.5)).toBeLessThan(0.02)
        expect(await image.evaluate((img: HTMLImageElement) => img.currentSrc)).toMatch(
          theme === 'light'
            ? /\/images\/gaming-setup-light-(600|960|1440)\.webp$/
            : /\/images\/gaming-setup-(600|960|1440)\.webp$/,
        )
        if (width < 768) {
          expect(photo.y).toBeGreaterThanOrEqual(heading.y + heading.height)
          const bottomBar = await box(page.locator('.storefront-bottom-nav'))
          expect(heading.y + heading.height).toBeLessThan(bottomBar.y)
        } else if (locale === 'ar') {
          expect(photo.x + photo.width).toBeLessThan(heading.x)
        } else {
          expect(heading.x + heading.width).toBeLessThan(photo.x)
        }
        if (width >= 1024) expect(heroBox.height).toBeLessThan(500)
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          ),
        ).toBeLessThanOrEqual(1)
        if (
          testInfo.project.name === 'desktop' &&
          ((width === 320 && locale === 'fr' && theme === 'light') ||
            (width === 1440 && locale === 'ar' && theme === 'dark'))
        ) {
          await page.screenshot({ path: testInfo.outputPath('hero.png'), animations: 'disabled' })
        }
      }
    })
  }
}

test('theme toggle swaps one responsive hero photo without moving its frame', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/images/gaming-setup-')) requests.push(request.url())
  })
  await page.goto('/')
  const image = page.locator('.storefront-hero').getByRole('img', { name: copy.fr.photo })
  const currentSource = () => image.evaluate((img: HTMLImageElement) => img.currentSrc)
  const themeToggle = page.getByRole('button', { name: 'Changer de thème', exact: true })
  await expect.poll(currentSource).toMatch(/\/gaming-setup-(600|960|1440)\.webp$/)
  await image.evaluate((img: HTMLImageElement) => img.decode())
  await expect(page.locator('.storefront-hero').getByText(copy.fr.pickup, { exact: true })).toBeVisible()
  expect(requests.length).toBeGreaterThan(0)
  expect(requests.every((url) => !url.includes('gaming-setup-light-'))).toBe(true)
  const initialBox = await box(image)

  await themeToggle.click()
  await expect.poll(currentSource).toMatch(/\/gaming-setup-light-(600|960|1440)\.webp$/)
  await image.evaluate((img: HTMLImageElement) => img.decode())
  await expect(page.locator('.storefront-hero-media img')).toHaveCount(1)
  expect(await image.boundingBox()).toEqual(initialBox)

  await themeToggle.click()
  await expect.poll(currentSource).toMatch(/\/gaming-setup-(600|960|1440)\.webp$/)
  await image.evaluate((img: HTMLImageElement) => img.decode())
  expect(await image.boundingBox()).toEqual(initialBox)
})

test('hero photo reserves its size while a delayed image loads', async ({ page }) => {
  let release = () => {}
  const response = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route('**/images/gaming-setup-*.webp', async (route) => {
    await response
    await route.continue()
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const hero = page.locator('.storefront-hero')
    await expect(hero.getByText(copy.fr.pickup, { exact: true })).toBeVisible()
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    const image = hero.getByRole('img', { name: copy.fr.photo })
    const before = await box(image)
    expect(await image.evaluate((img: HTMLImageElement) => img.complete)).toBe(false)
    release()
    await image.evaluate((img: HTMLImageElement) => img.decode())
    expect(await image.boundingBox()).toEqual(before)
  } finally {
    release()
  }
})

test('saved hero titles and image controls work while links and disabled commerce options stay hidden', async ({
  page,
}) => {
  await page.goto('/')
  await page.evaluate(async () => {
    const modulePath = '/src/data/demo/seed.ts'
    const { createDemoDatabase } = await import(modulePath)
    const db = createDemoDatabase()
    db.settings.appearance.hero.title = { fr: 'Sélection du magasin', ar: 'اختيارات المتجر' }
    db.settings.appearance.hero.subtitle = {
      fr: 'Une sélection préparée par notre équipe.',
      ar: 'تشكيلة أعدها فريقنا.',
    }
    db.settings.appearance.hero.primaryCta.href = '/promotions'
    db.settings.appearance.hero.secondaryCta = null
    db.settings.commerce.pickupEnabled = false
    for (const method of db.paymentMethods) {
      if (method.code === 'cash_on_delivery') method.isEnabled = false
    }
    db.banners.push(
      ...[600, 960].map((width, index) => ({
        id: `test-hero-${width}`,
        title: { fr: `Photo du magasin ${index + 1}`, ar: `صورة المتجر ${index + 1}` },
        subtitle: null,
        ctaLabel: null,
        ctaHref: '/promotions',
        placement: 'hero' as const,
        tone: 'blue' as const,
        imageUrl: `/images/gaming-setup-${width}.webp`,
        isVisible: true,
        sortOrder: index,
        startsAt: null,
        endsAt: null,
      })),
    )
    localStorage.setItem('ew-demo-db', JSON.stringify(db))
  })
  await page.reload()
  const hero = page.locator('.storefront-hero')
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Sélection du magasin')
  await expect(hero.getByText('Une sélection préparée par notre équipe.', { exact: true })).toBeVisible()
  await expect(hero.getByRole('link')).toHaveCount(0)
  await expect(hero.getByRole('link', { name: copy.fr.repair })).toHaveCount(0)
  await expect(hero.getByText(copy.fr.pickup, { exact: true })).toHaveCount(0)
  await expect(hero.getByText(copy.fr.cash, { exact: true })).toHaveCount(0)
  await expect(hero.getByRole('list')).toHaveCount(0)
  await expect(hero.getByRole('img', { name: 'Photo du magasin 1' })).toHaveAttribute(
    'src',
    '/images/gaming-setup-600.webp',
  )
  await hero.getByRole('button', { name: 'Afficher le visuel 2 sur 2' }).click()
  await expect(hero.getByRole('img', { name: 'Photo du magasin 2' })).toHaveAttribute(
    'src',
    '/images/gaming-setup-960.webp',
  )
  await expect(hero.getByRole('link')).toHaveCount(0)
})

test('the original seeded hero gets the new storefront default without rewriting its saved settings', async ({
  page,
}) => {
  const seed = await readFile('supabase/migrations/20260101000005_seed_content.sql', 'utf8')
  const oldSettings = JSON.parse(seed.match(/values \(1, '(.+)'::jsonb\)/)![1]!.replaceAll("''", "'"))
  const savedHero = oldSettings.appearance.hero
  await page.goto('/')
  await page.evaluate(async (hero) => {
    const modulePath = '/src/data/demo/seed.ts'
    const { createDemoDatabase } = await import(modulePath)
    const db = createDemoDatabase()
    db.settings.appearance.hero = hero
    localStorage.setItem('ew-demo-db', JSON.stringify(db))
  }, savedHero)
  await page.reload()
  await expect(page.locator('.storefront-hero').getByRole('heading', { level: 1 })).toHaveText(
    copy.fr.heading,
  )
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('ew-demo-db')!).settings.appearance.hero),
  ).toEqual(savedHero)
})
