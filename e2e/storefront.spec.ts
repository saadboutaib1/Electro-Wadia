import { expect, test, type Page } from '@playwright/test'

/** Fails the test on uncaught page errors (React crashes, CSP issues…). */
function watchErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  return errors
}

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(1)
}

function productPageCartButton(page: Page) {
  return page
    .getByRole('button', { name: 'Ajouter au panier', exact: true })
    .and(page.locator('button:not(article button)'))
    .filter({ visible: true })
}

async function switchToArabic(page: Page, inDrawer: boolean) {
  if (inDrawer) await page.getByRole('button', { name: 'Ouvrir le menu' }).click()
  await page.getByRole('button', { name: /^AR .*العربية$/ }).click()
  if (inDrawer) {
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  }
}

test('home page renders the hero and sections with a clean header', async ({ page, isMobile }) => {
  const errors = watchErrors(page)
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Votre expérience tech commence chez ELECTRO WADIA.',
  )
  await expect(page.getByText(/Mode démonstration — produits/)).toHaveCount(0)
  await expect(page.locator('.storefront-hero-media img')).toHaveJSProperty('complete', true)
  expect(
    await page
      .locator('.storefront-hero-media img')
      .evaluate((image: HTMLImageElement) => image.naturalWidth),
  ).toBeGreaterThan(0)
  await expect(page.getByRole('heading', { name: 'Catégories populaires' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Offres spéciales' })).toBeVisible()
  await noHorizontalOverflow(page)
  expect(errors).toEqual([])
})

test('switches to Arabic with a right-to-left layout and persists it', async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 })
  await page.goto('/')
  await switchToArabic(page, isMobile)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('تجربتكم التقنية تبدأ مع ELECTRO WADIA.')
  await noHorizontalOverflow(page)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
})

test('search suggestions lead to a product page', async ({ page }) => {
  await page.goto('/')
  // Desktop and mobile each render their own search box; only one is visible.
  const box = page.getByRole('combobox').filter({ visible: true }).first()
  await box.fill('chargeur')
  const option = page.getByRole('option').first()
  await expect(option).toBeVisible()
  await option.click()
  await expect(page).toHaveURL(/\/produit\//)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
})

const searchViewports = [
  { width: 320, locale: 'fr', theme: 'light' },
  { width: 390, locale: 'ar', theme: 'dark' },
  { width: 768, locale: 'fr', theme: 'dark' },
  { width: 1024, locale: 'ar', theme: 'light' },
  { width: 1440, locale: 'fr', theme: 'light' },
  { width: 1920, locale: 'ar', theme: 'dark' },
] as const

for (const { width, locale, theme } of searchViewports) {
  test(`catalog search fits ${width}px in ${locale}/${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
    await page.goto(`/?lang=${locale}`)
    const html = page.locator('html')
    await expect(html).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    if (theme === 'dark') await expect(html).toHaveClass(/\bdark\b/)
    else await expect(html).not.toHaveClass(/\bdark\b/)

    const input = page.getByRole('banner').getByRole('combobox')
    await expect(input).toHaveCount(1)
    await input.fill(locale === 'ar' ? '16GB أوربكس' : 'DEMO-1098')
    const suggestions = page.getByRole('listbox')
    const result = suggestions.getByRole('option', {
      name: locale === 'ar' ? /DEMO-1014/ : /DEMO-1098/,
    })
    await expect(result).toBeVisible()
    await expect(result).toContainText(locale === 'ar' ? 'درهم' : 'DH')
    await expect(result).toContainText(locale === 'ar' ? /متوفر|المخزون/ : /stock/)
    const box = await suggestions.boundingBox()
    expect(box?.x).toBeGreaterThanOrEqual(0)
    expect(box!.x + box!.width).toBeLessThanOrEqual(width)
    await noHorizontalOverflow(page)

    await page.getByRole('button', { name: /Voir tous les résultats|عرض كل النتائج/ }).click()
    await expect(page).toHaveURL(/\/recherche\?q=/)
    await expect(page.locator('#sort')).toHaveValue('relevance')
    await expect(page.locator('main a[href*="/produit/"]').first()).toBeVisible()
    await noHorizontalOverflow(page)
  })
}

test('search distinguishes cached and uncached queries offline and recovers on reconnect', async ({
  context,
  page,
}) => {
  await page.goto('/')
  const input = page.getByRole('banner').getByRole('combobox')
  const suggestion = page.getByRole('option', { name: /DEMO-1098/ })
  await input.fill('DEMO-1098')
  await expect(suggestion).toBeVisible()
  await input.press('Enter')
  await expect(page.locator('#sort')).toHaveValue('relevance')
  await expect(page.locator('main a[href*="nexo-ram-ddr4-16go"]').first()).toBeVisible()

  await context.setOffline(true)
  await expect(page.getByRole('main').getByText(/Résultats déjà chargés/)).toBeVisible()
  await input.focus()
  await expect(page.getByRole('banner').getByText(/Résultats déjà chargés/)).toBeVisible()
  await expect(suggestion).toBeVisible()
  await input.fill('DEMO-1007')
  await expect(page.getByRole('banner').getByText(/La recherche reprendra/)).toBeVisible()
  await expect(suggestion).toHaveCount(0)
  await input.press('Enter')
  await expect(page).toHaveURL(/q=DEMO-1098$/)

  await context.setOffline(false)
  await expect(page.getByRole('option', { name: /DEMO-1007/ })).toBeVisible()
  await expect(page.getByRole('main').getByText(/Résultats déjà chargés/)).toHaveCount(0)
  await input.press('ArrowDown')
  await expect(page.getByRole('option', { name: /DEMO-1007/, selected: true })).toBeVisible()
  await input.press('Enter')
  await expect(page).toHaveURL(/\/produit\/orbix-probook-15-i5$/)
})

test('official branding follows the theme and fits a compact RTL header', async ({ page, isMobile }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/')
  const header = page.getByRole('banner')
  const wordmark = header.getByRole('img', { name: 'ELECTRO WADIA', exact: true })
  await expect(wordmark).toHaveAttribute('src', '/branding/logo-light.webp')
  const lightBox = await wordmark.boundingBox()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(wordmark).toHaveAttribute('src', '/branding/logo-dark.webp')
  await wordmark.evaluate((img: HTMLImageElement) => img.decode())
  expect(await wordmark.boundingBox()).toEqual(lightBox)

  await switchToArabic(page, isMobile)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  if (isMobile) {
    await page.setViewportSize({ width: 320, height: 800 })
    await expect(wordmark).toHaveAttribute('src', '/icons/icon-192.png')
  }
  await noHorizontalOverflow(page)
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.ico')
})

for (const locale of ['fr', 'ar'] as const) {
  test(`header favorites sits next to the cart at narrow widths in ${locale}`, async ({ page }) => {
    await page.goto(`/?lang=${locale}`)
    const header = page.getByRole('banner')
    const favorite = header.getByRole('link', { name: locale === 'fr' ? 'Mes favoris' : 'المفضلة' })
    const cart = header.getByRole('button', { name: /Ouvrir le panier|فتح السلة/ })
    const logo = header.getByRole('img', { name: 'ELECTRO WADIA', exact: true })
    const root = page.locator('html')
    await expect(root).toHaveAttribute('dir', locale === 'fr' ? 'ltr' : 'rtl')

    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme })
      if (theme === 'dark') await expect(root).toHaveClass(/\bdark\b/)
      else await expect(root).not.toHaveClass(/\bdark\b/)

      for (const width of [320, 390, 400, 768, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        await expect(favorite).toBeVisible()
        await expect(cart).toBeVisible()
        await expect(logo).toBeVisible()
        const [heart, bag, brand] = await Promise.all([
          favorite.boundingBox(),
          cart.boundingBox(),
          logo.boundingBox(),
        ])
        for (const bounds of [heart!, bag!, brand!]) {
          expect(bounds.x).toBeGreaterThanOrEqual(0)
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width)
        }
        expect(heart!.width).toBeGreaterThanOrEqual(44)
        expect(heart!.height).toBeGreaterThanOrEqual(44)
        expect(Math.abs(heart!.y - bag!.y)).toBeLessThanOrEqual(1)
        const gap = locale === 'ar' ? heart!.x - (bag!.x + bag!.width) : bag!.x - (heart!.x + heart!.width)
        expect(gap).toBeGreaterThanOrEqual(0)
        expect(gap).toBeLessThanOrEqual(8)
        await noHorizontalOverflow(page)
      }
    }

    await page.setViewportSize({ width: 320, height: 800 })
    await expect(page.locator('.storefront-bottom-nav a[href="/favoris"]')).toBeVisible()
    await favorite.click()
    await expect(page).toHaveURL(/\/favoris$/)
  })
}

for (const [width, locale] of [
  [320, 'fr'],
  [390, 'ar'],
  [768, 'fr'],
  [1024, 'ar'],
  [1440, 'fr'],
  [1920, 'ar'],
] as const) {
  test(`storefront surfaces switch themes at ${width}px in ${locale}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto(`/?lang=${locale}`)
    const header = page.getByRole('banner')
    const footer = page.getByRole('contentinfo')
    const hero = page.locator('.storefront-hero')
    const cart = header.getByRole('button', { name: /Ouvrir le panier|فتح السلة/ })
    const theme = page.getByRole('button', { name: /^(Changer de thème|تغيير المظهر)$/ })
    const menu = header.getByRole('button', { name: /^(Ouvrir le menu|فتح القائمة)$/ })
    const root = page.locator('html')
    await expect(root).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
    await expect(hero).toBeVisible()
    const lightHeader = await header.evaluate((el) => getComputedStyle(el).backgroundColor)

    for (const mode of ['light', 'dark'] as const) {
      const dark = mode === 'dark'
      if (dark) {
        if (width < 1024) await menu.click()
        await theme.focus()
        await page.keyboard.press('Shift+Tab')
        await page.keyboard.press('Tab')
        await expect(theme).toBeFocused()
        await expect(theme).toHaveCSS('outline-width', '2px')
        await theme.press('Enter')
        if (width < 1024) {
          await page.keyboard.press('Escape')
          await expect(page.getByRole('dialog')).toBeHidden()
        }
        await expect(root).toHaveClass(/\bdark\b/)
        await expect(header).not.toHaveCSS('background-color', lightHeader)
      }

      const pageColor = dark ? 'rgb(8, 13, 22)' : 'rgb(245, 247, 251)'
      const cardColor = dark ? 'rgb(16, 25, 38)' : 'rgb(255, 255, 255)'
      const textColor = dark ? 'rgb(230, 237, 246)' : 'rgb(11, 23, 38)'
      await expect(page.locator('body')).toHaveCSS('background-color', pageColor)
      await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
        'content',
        dark ? '#080d16' : '#f5f7fb',
      )
      await expect(hero).toHaveCSS('background-color', pageColor)
      await expect(hero).toHaveCSS('color', textColor)
      await expect(footer).toHaveCSS('background-color', cardColor)
      await expect(footer).toHaveCSS('color', textColor)
      await expect(footer.getByRole('img', { name: 'ELECTRO WADIA', exact: true })).toHaveAttribute(
        'src',
        `/branding/logo-${mode}.webp`,
      )

      const bottomNav = page.locator('.storefront-bottom-nav')
      if (width < 1024) {
        await expect(bottomNav).toBeVisible()
        await expect(bottomNav).toHaveCSS('color', textColor)
      } else await expect(bottomNav).toBeHidden()

      const input = header.getByRole('combobox')
      await expect(input).toHaveCount(1)
      await input.fill('DEMO-1098')
      await expect(header.getByRole('listbox').getByRole('option', { name: /DEMO-1098/ })).toBeVisible()
      await expect(input).toHaveCSS('color', textColor)
      await noHorizontalOverflow(page)
      await input.press('Escape')
      await expect(header.getByRole('listbox')).toHaveCount(0)

      await cart.click()
      const drawer = page.getByRole('dialog')
      await expect(drawer).toHaveCSS('color', textColor)
      await expect(drawer).toHaveCSS('background-color', dark ? 'rgb(20, 31, 46)' : cardColor)
      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      await noHorizontalOverflow(page)

      if (testInfo.project.name === 'desktop' && (width === 320 || width === 1440 || width === 1024)) {
        await page.screenshot({ path: testInfo.outputPath(`home-${mode}.png`), animations: 'disabled' })
      }
    }
    await page.reload()
    await expect(root).toHaveClass(/\bdark\b/)
    await page.goto('/devis')
    const nameField = page.locator('#customerName')
    await expect(nameField).toBeVisible()
    await expect(nameField).toHaveCSS('color', 'rgb(230, 237, 246)')
    await expect(nameField).toHaveCSS('background-color', 'rgb(16, 25, 38)')
    await nameField.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(nameField).toBeFocused()
    await expect(nameField).toHaveCSS('border-top-color', 'rgb(96, 165, 250)')
    if (width < 1024) await menu.click()
    await theme.click()
    if (width < 1024) await page.keyboard.press('Escape')
    await expect(root).not.toHaveClass(/\bdark\b/)
    await expect(nameField).toHaveCSS('color', 'rgb(11, 23, 38)')
    await expect(nameField).toHaveCSS('background-color', 'rgb(255, 255, 255)')
    await noHorizontalOverflow(page)
  })
}

for (const width of [390, 768, 1023, 1024, 1440]) {
  test(`storefront preferences appear once in the right place at ${width}px`, async ({ page }) => {
    const inDrawer = width < 1024
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' })
    await page.goto('/')

    const root = page.locator('html')
    const header = page.locator('header.storefront-header')
    const dialog = page.getByRole('dialog')
    const menu = header.getByRole('button', { name: 'Ouvrir le menu' })
    const language = (code: 'FR' | 'AR') => page.getByRole('button', { name: new RegExp(`^${code} `) })
    const themeName = /^(Changer de thème|تغيير المظهر)$/
    const theme = page.getByRole('button', { name: themeName })

    if (inDrawer) {
      await expect(language('FR')).toHaveCount(0)
      await expect(language('AR')).toHaveCount(0)
      await expect(theme).toHaveCount(0)
      await menu.click()
      await expect(dialog).toBeVisible()
      await expect(header.locator('button[lang="fr"]')).toBeHidden()
      await expect(header.locator('button[lang="ar"]')).toBeHidden()
    } else {
      await expect(menu).toBeHidden()
      await expect(dialog).toBeHidden()
    }

    const surface = inDrawer ? dialog : header
    const preferences = surface.getByRole('group', { name: /\/ (Changer de thème|تغيير المظهر)$/ })
    await expect(preferences.getByRole('button')).toHaveCount(3)
    await expect(language('FR')).toHaveCount(1)
    await expect(language('AR')).toHaveCount(1)
    await expect(theme).toHaveCount(1)
    await expect(language('FR')).toHaveAttribute('aria-pressed', 'true')
    await expect(root).toHaveAttribute('dir', 'ltr')
    await expect(theme.locator('.lucide-moon')).toBeVisible()

    await language('FR').focus()
    await page.keyboard.press('Tab')
    await expect(language('AR')).toBeFocused()
    await expect(language('AR')).toHaveCSS('outline-width', '2px')
    await page.keyboard.press('Enter')
    await expect(root).toHaveAttribute('lang', 'ar')
    await expect(root).toHaveAttribute('dir', 'rtl')
    await expect(language('AR')).toHaveAttribute('aria-pressed', 'true')
    await expect(theme.locator('.lucide-moon')).toBeVisible()

    await theme.click()
    await expect(root).toHaveClass(/\bdark\b/)
    await expect(theme.locator('.lucide-sun')).toBeVisible()
    await language('FR').click()
    await expect(root).toHaveAttribute('lang', 'fr')
    await expect(root).toHaveAttribute('dir', 'ltr')
    await expect(theme.locator('.lucide-sun')).toBeVisible()
    await theme.click()
    await expect(root).not.toHaveClass(/\bdark\b/)
    await expect(theme.locator('.lucide-moon')).toBeVisible()
    await noHorizontalOverflow(page)

    if (width === 1023) {
      await page.setViewportSize({ width: 1024, height: 900 })
      await expect(dialog).toBeHidden()
      await expect(header.getByRole('button', { name: themeName })).toBeVisible()
      await page.setViewportSize({ width: 1023, height: 900 })
      await expect(menu).toBeVisible()
      await expect(dialog).toBeHidden()
      await expect(theme).toHaveCount(0)
    }
  })
}

test('catalog filters update results and the URL', async ({ page, isMobile }) => {
  await page.goto('/categorie/pc-portables')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('PC Portables')
  const results = page.getByText(/\d+ produits?/).first()
  const before = await results.textContent()
  if (isMobile) await page.getByRole('button', { name: /Filtres/ }).click()
  // The checkbox is URL-driven (controlled): click, then assert on the URL.
  await page.getByRole('checkbox', { name: 'Reconditionné' }).first().click()
  await expect(page).toHaveURL(/etat=refurbished/)
  await expect(results).not.toHaveText(before ?? '')
})

test('complete checkout with store pickup (cash) and get a reference', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/produit/nexo-ram-ddr4-16go')
  await productPageCartButton(page).click()
  await expect(page.getByText(/a été ajouté au panier/)).toBeVisible()
  await page.goto('/commande')
  await page.getByLabel('Nom complet').fill('Client Test')
  await page.getByLabel('Téléphone').fill('06 12 34 56 78')
  await page.getByRole('radio', { name: /Retrait en magasin/ }).check()
  await page.getByRole('button', { name: 'Confirmer la commande' }).click()
  await expect(page).toHaveURL(/\/commande\/confirmation/)
  await expect(page.getByRole('button', { name: /EW-\d{6}-D\d{3}/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('checkout validates Moroccan phone numbers', async ({ page }) => {
  await page.goto('/produit/nexo-ssd-nvme-1to')
  await productPageCartButton(page).click()
  await page.goto('/commande')
  await page.getByLabel('Nom complet').fill('Client Test')
  await page.getByLabel('Téléphone').fill('12345')
  await page.getByRole('button', { name: 'Confirmer la commande' }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Numéro marocain invalide' })).toBeVisible()
})

test('WhatsApp cart order saves a pending request and opens wa.me with an encoded message', async ({
  page,
  context,
}) => {
  await page.goto('/produit/voltara-chargeur-65w-usbc')
  await productPageCartButton(page).click()
  await page.goto('/commande?via=whatsapp')
  await page.getByLabel('Nom complet').fill('Client WhatsApp')
  await page.getByLabel('Téléphone').fill('0712345678')
  await page.getByRole('radio', { name: /Retrait en magasin/ }).check()
  // Capture the wa.me navigation without leaving the test environment.
  await context.route('https://wa.me/**', (route) => route.fulfill({ status: 200, body: 'whatsapp' }))
  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Envoyer la commande sur WhatsApp' }).click()
  const popup = await popupPromise
  const url = new URL(popup.url())
  expect(url.hostname).toBe('wa.me')
  expect(url.pathname).toBe('/212620022213')
  const text = url.searchParams.get('text') ?? ''
  expect(text).toContain('Référence de commande : EW-')
  expect(text).toContain('Chargeur Voltara USB-C 65 W')
  expect(text).toContain('Mode de réception : Retrait en magasin')
  await expect(page.getByRole('heading', { name: /demande de commande est enregistrée/ })).toBeVisible()
})

test('favorites and comparison persist locally', async ({ page }) => {
  await page.goto('/produit/orbix-probook-15-i5')
  await page
    .getByRole('button', { name: /Ajouter aux favoris/ })
    .first()
    .click()
  await page
    .getByRole('button', { name: /^Comparer$/ })
    .first()
    .click()
  await page.goto('/favoris')
  await expect(page.getByRole('link', { name: /Orbix ProBook 15/ }).first()).toBeVisible()
  await page.goto('/comparateur')
  await expect(page.getByRole('table')).toContainText('Processeur')
})

test('quote request is saved with a reference', async ({ page }) => {
  await page.goto('/devis?type=repair')
  await page.getByLabel('Nom complet').fill('Client Réparation')
  await page.getByLabel('Téléphone').fill('0612345678')
  await page.getByLabel("Type d'appareil / d'installation").fill('PC portable')
  await page.getByLabel('Description du problème ou du besoin').fill("L'écran reste noir au démarrage.")
  await page.getByRole('button', { name: 'Envoyer la demande' }).click()
  await expect(page.getByText(/SR-\d{6}-D\d{3}/)).toBeVisible()
})

test('unknown routes show the 404 page', async ({ page }) => {
  await page.goto('/cette-page-nexiste-pas')
  await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible()
})
