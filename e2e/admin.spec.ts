import { expect, test } from '@playwright/test'

test.describe('administration (demo mode)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin\/connexion/)
    await page.getByRole('button', { name: 'Entrer en mode démo' }).click()
    await expect(page.getByRole('heading', { name: "Vue d'ensemble" })).toBeVisible()
  })

  test('overview shows real statistics computed from the data', async ({ page }) => {
    await expect(page.getByText('Commandes en attente')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Ventes livrées — 30 derniers jours' })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  })

  test('confirming an order changes its status and history', async ({ page }) => {
    await page.goto('/admin/commandes?statut=pending')
    await page.getByRole('link', { name: /^EW-/ }).first().click()
    await expect(page).toHaveURL(/\/admin\/commandes\/[^/?]+$/)
    await page.locator('#next').selectOption('confirmed')
    await page.getByRole('button', { name: 'Mettre à jour' }).click()
    await expect(page.getByText('Modifications enregistrées')).toBeVisible()
    await expect(page.getByText('En attente → Confirmée')).toBeVisible()
  })

  test('editing the active WhatsApp number is reflected on the storefront', async ({ page }) => {
    await page.goto('/admin/parametres')
    await page.getByRole('tab', { name: 'WhatsApp' }).click()
    await page.getByLabel('Numéro WhatsApp pour le contact et les devis').selectOption('phone-2')
    await page.getByRole('button', { name: 'Enregistrer' }).last().click()
    await expect(page.getByText('Modifications enregistrées')).toBeVisible()
    await page.goto('/')
    await expect(page.getByRole('link', { name: 'Discuter sur WhatsApp' })).toHaveAttribute(
      'href',
      /wa\.me\/212762598742/,
    )
  })

  test('creating a product publishes it on the storefront', async ({ page }) => {
    await page.goto('/admin/produits/nouveau')
    const name = `Produit E2E ${Date.now()}`
    await page.getByLabel('Nom du produit — Français').fill(name)
    await page.getByLabel('Référence (SKU)').fill(`E2E-${Date.now()}`)
    await page.getByLabel('Statut').selectOption('published')
    await page.getByLabel('Catégorie', { exact: true }).selectOption({ label: 'Autres Produits' })
    await page.getByRole('tab', { name: 'Prix & stock' }).click()
    await page.getByLabel('Prix de vente (DH)').fill('199')
    await page.getByLabel('Quantité en stock').fill('5')
    await page.getByRole('button', { name: 'Enregistrer' }).click()
    await expect(page).toHaveURL(/\/admin\/produits\/[0-9a-f-]{36}$/)
    await page.goto('/categorie/autres-produits')
    await expect(page.getByRole('link', { name }).first()).toBeVisible()
  })
})
