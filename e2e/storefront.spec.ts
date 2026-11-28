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

test('home page renders the hero, demo notice and sections', async ({ page }) => {
  const errors = watchErrors(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('technologie')
  await expect(page.getByRole('note')).toContainText('démonstration')
  await expect(page.getByRole('heading', { name: 'Catégories populaires' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Offres spéciales' })).toBeVisible()
  await noHorizontalOverflow(page)
  expect(errors).toEqual([])
})

test('switches to Arabic with a right-to-left layout and persists it', async ({ page }) => {
  await page.goto('/')
  const switcher = page.getByRole('button', { name: /العربية|التبديل إلى العربية/ }).first()
  await switcher.click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('التكنولوجيا')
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
  await page.getByRole('button', { name: 'Ajouter au panier' }).filter({ visible: true }).first().click()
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
  await page.getByRole('button', { name: 'Ajouter au panier' }).filter({ visible: true }).first().click()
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
  await page.getByRole('button', { name: 'Ajouter au panier' }).filter({ visible: true }).first().click()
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
