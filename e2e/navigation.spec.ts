import { expect, test, type Locator, type Page } from '@playwright/test'

const widths = [320, 375, 390, 430, 640, 768, 1024, 1280, 1440, 1920]

const labels = {
  fr: {
    primary: 'Navigation principale',
    menu: 'Ouvrir le menu',
    home: 'Accueil',
    catalogue: 'Catalogue',
    promotions: 'Promotions',
    services: 'Services',
    contact: 'Contact',
    compare: 'Comparateur',
    bottom: ['Accueil', 'Catalogue', 'Favoris', 'Services', 'Panier'],
    serviceLinks: [
      'Réparation informatique',
      'Caméras de surveillance',
      'Systèmes d’alarme',
      'Électricité & Installation',
      'Demander un devis',
    ],
  },
  ar: {
    primary: 'التنقل الرئيسي',
    menu: 'فتح القائمة',
    home: 'الرئيسية',
    catalogue: 'الكتالوج',
    promotions: 'العروض',
    services: 'الخدمات',
    contact: 'اتصل بنا',
    compare: 'المقارنة',
    bottom: ['الرئيسية', 'الكتالوج', 'المفضلة', 'الخدمات', 'سلة التسوق'],
    serviceLinks: ['إصلاح الحواسيب', 'كاميرات المراقبة', 'أنظمة الإنذار', 'الكهرباء والتركيب', 'طلب عرض سعر'],
  },
}

async function expectNoOverflow(page: Page) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1)
}

async function expectInsideViewport(locator: Locator, width: number) {
  await expect(locator).toBeVisible()
  const box = await locator.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(-1)
  expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1)
}

for (const locale of ['fr', 'ar'] as const) {
  for (const theme of ['light', 'dark'] as const) {
    test(`navigation fits all required widths in ${locale}/${theme}`, async ({ page }, testInfo) => {
      test.setTimeout(90_000)
      const copy = labels[locale]
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      await page.goto(`/?lang=${locale}`)
      const html = page.locator('html')
      await expect(html).toHaveAttribute('dir', locale === 'ar' ? 'rtl' : 'ltr')
      if (theme === 'dark') await expect(html).toHaveClass(/\bdark\b/)
      else await expect(html).not.toHaveClass(/\bdark\b/)
      const header = page.getByRole('banner')
      const desktopNav = header.getByRole('navigation', { name: copy.primary })
      const bottom = page.locator('.storefront-bottom-nav')
      const toggle = page.getByRole('button', { name: /^(Changer de thème|تغيير المظهر)$/ })

      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 })
        await expectNoOverflow(page)
        if (width < 1024) {
          await expect(desktopNav).toBeHidden()
          await expect(toggle).toHaveCount(0)
          await expectInsideViewport(bottom, width)
          await expect(bottom.locator(':scope > div > *')).toHaveCount(5)
          for (const name of copy.bottom) await expect(bottom.getByText(name, { exact: true })).toBeVisible()

          await header.getByRole('button', { name: copy.menu }).click()
          const drawer = page.getByRole('dialog')
          await expectInsideViewport(drawer, width)
          await expect(toggle).toHaveCount(1)
          const drawerNav = drawer.getByRole('navigation', { name: copy.primary })
          await expect(drawerNav.locator(':scope > ul > li')).toHaveCount(5)
          await expect(drawerNav.getByRole('link', { name: copy.catalogue })).toHaveAttribute(
            'href',
            '/boutique',
          )
          await expect(drawerNav.getByRole('link', { name: copy.compare })).toHaveAttribute(
            'href',
            '/comparateur',
          )
          const services = drawerNav.getByRole('button', { name: copy.services })
          await expect(services).toHaveAttribute('aria-expanded', 'false')
          await services.click()
          await expect(services).toHaveAttribute('aria-expanded', 'true')
          for (const name of copy.serviceLinks)
            await expect(drawerNav.getByRole('link', { name, exact: true })).toBeVisible()
          if (testInfo.project.name === 'desktop' && width === 390 && locale === 'ar' && theme === 'dark') {
            await page.screenshot({ path: testInfo.outputPath('mobile-drawer.png'), animations: 'disabled' })
          }
          await services.click()
          await expect(drawerNav.getByRole('link', { name: copy.serviceLinks[0] })).toBeHidden()
          await page.keyboard.press('Escape')
          await expect(drawer).toBeHidden()
        } else {
          await expect(bottom).toBeHidden()
          await expect(toggle).toHaveCount(1)
          await expectInsideViewport(desktopNav, width)
          await expect(desktopNav.locator(':scope > ul > li')).toHaveText([
            copy.home,
            copy.catalogue,
            copy.promotions,
            copy.services,
            copy.contact,
          ])
          await expect(desktopNav.getByRole('link', { name: copy.home })).toHaveAttribute(
            'aria-current',
            'page',
          )

          const services = desktopNav.getByRole('button', { name: copy.services })
          await services.press('ArrowDown')
          const menu = page.getByRole('menu')
          await expectInsideViewport(menu, width)
          await expect(menu).toHaveCSS('direction', locale === 'ar' ? 'rtl' : 'ltr')
          await expect(menu).toHaveCSS(
            'background-color',
            theme === 'dark' ? 'rgb(20, 31, 46)' : 'rgb(255, 255, 255)',
          )
          await expect(menu.getByRole('menuitem')).toHaveText(copy.serviceLinks)
          const triggerBounds = (await services.boundingBox())!
          const menuBounds = (await menu.boundingBox())!
          expect(menuBounds.y).toBeGreaterThanOrEqual(triggerBounds.y + triggerBounds.height)
          const alignment =
            locale === 'ar'
              ? menuBounds.x + menuBounds.width - triggerBounds.x - triggerBounds.width
              : menuBounds.x - triggerBounds.x
          expect(Math.abs(alignment)).toBeLessThanOrEqual(1)
          await expect(menu.getByRole('menuitem').first()).toBeFocused()
          await page.keyboard.press('ArrowDown')
          await expect(menu.getByRole('menuitem').nth(1)).toBeFocused()
          if (testInfo.project.name === 'desktop' && width === 1440 && locale === 'fr' && theme === 'light') {
            await page.screenshot({
              path: testInfo.outputPath('desktop-services.png'),
              animations: 'disabled',
            })
          }
          await page.keyboard.press('Escape')
          await expect(menu).toBeHidden()
          await expect(services).toBeFocused()
          await services.click()
          await expect(menu).toBeVisible()
          await page.getByRole('heading', { level: 1 }).click()
          await expect(menu).toBeHidden()
        }
      }
    })
  }
}

test('desktop services reach existing routes and scroll to the matching installation cards', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const navigation = page.getByRole('navigation', { name: labels.fr.primary })
  const services = navigation.getByRole('button', { name: labels.fr.services })
  for (const [index, suffix] of [
    [0, '/services/reparation'],
    [1, '/services/installation#installation-cameras-surveillance'],
    [2, '/services/installation#installation-systeme-alarme'],
    [3, '/services/installation#services-electricite'],
    [4, '/devis'],
  ] as const) {
    await services.click()
    await page.getByRole('menuitem', { name: labels.fr.serviceLinks[index] }).click()
    await expect(page).toHaveURL((url) => `${url.pathname}${url.hash}` === suffix)
    await expect(page.getByRole('menu')).toBeHidden()
    await expect(services).toHaveAttribute('aria-current', 'location')
    const anchor = suffix.split('#')[1]
    if (anchor) {
      await expect(page.locator(`#${anchor}`)).toBeInViewport({ ratio: 0.5 })
      await services.click()
      await expect(page.getByRole('menuitem', { name: labels.fr.serviceLinks[index] })).toHaveAttribute(
        'aria-current',
        'location',
      )
      if (index === 2) {
        await page.evaluate(() => window.scrollTo(0, 0))
        await page.getByRole('menuitem', { name: labels.fr.serviceLinks[index] }).click()
        await expect
          .poll(() => page.locator(`#${anchor}`).evaluate((el) => el.getBoundingClientRect().top))
          .toBeLessThan(200)
      } else {
        await page.keyboard.press('Escape')
      }
    }
  }

  for (const [label, path] of [
    ['Promotions', '/promotions'],
    ['Contact', '/contact'],
    ['Catalogue', '/boutique'],
  ]) {
    const link = navigation.getByRole('link', { name: label, exact: true })
    await link.click()
    await expect(page).toHaveURL((url) => url.pathname === path)
    await expect(link).toHaveAttribute('aria-current', 'page')
  }
  await page.getByRole('main').getByRole('link', { name: 'Nouveautés', exact: true }).click()
  await expect(page).toHaveURL(/\/nouveautes$/)
  await expect(navigation.getByRole('link', { name: 'Catalogue' })).toHaveAttribute(
    'aria-current',
    'location',
  )
  await services.click()
  await page.setViewportSize({ width: 768, height: 900 })
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(
    page.locator('.storefront-bottom-nav').getByRole('link', { name: 'Catalogue' }),
  ).toHaveAttribute('aria-current', 'location')
})

test('mobile drawer reaches services and the catalogue filters reach categories', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  const menuButton = page.getByRole('button', { name: labels.fr.menu })
  const drawer = page.getByRole('dialog')
  await menuButton.click()
  await drawer.getByRole('button', { name: labels.fr.services }).click()
  await drawer.getByRole('link', { name: labels.fr.serviceLinks[2] }).click()
  await expect(drawer).toBeHidden()
  await expect(page).toHaveURL(/#installation-systeme-alarme$/)
  await expect(page.locator('#installation-systeme-alarme')).toBeInViewport({ ratio: 0.5 })
  await expect(
    page.locator('.storefront-bottom-nav').getByRole('link', { name: 'Services' }),
  ).toHaveAttribute('aria-current', 'location')
  await menuButton.click()
  await drawer.getByRole('link', { name: labels.fr.catalogue }).click()
  await expect(page).toHaveURL(/\/boutique$/)
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: 'Filtres', exact: true }).click()
  await drawer.getByRole('link', { name: 'PC Portables', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect(page).toHaveURL(/\/categorie\/pc-portables$/)
  await expectNoOverflow(page)
})
