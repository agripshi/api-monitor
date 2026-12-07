import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Mock mode (see playwright.config.js): data is simulated and lives in the page memory.

test('main journey: dashboard → monitors → create → detail → run check → edit → archive', async ({
  page,
}) => {
  await page.goto('/dashboard')
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByText(/simulated/i).first()).toBeVisible()

  await page.getByRole('link', { name: 'Monitors' }).first().click()
  await expect(page.getByRole('heading', { name: 'Monitors', exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Create monitor' }).click()
  await page.getByLabel('Name').fill('E2E Billing API')
  await page.getByLabel('Target URL').fill('https://billing.example.com/health')
  await page.getByRole('button', { name: 'Create monitor' }).click()

  await expect(page.getByRole('heading', { name: 'E2E Billing API' })).toBeVisible()
  await page.getByRole('button', { name: 'Run simulated check' }).click()
  await expect(page.getByText(/Simulated check completed:/)).toBeVisible()

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Name').fill('E2E Billing API v2')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByRole('heading', { name: 'E2E Billing API v2' })).toBeVisible()

  await page.getByRole('button', { name: 'Archive' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Archive' }).click()
  await expect(page.getByRole('heading', { name: 'Monitors', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'E2E Billing API v2' })).toHaveCount(0)
})

test('unknown routes show the not-found page', async ({ page }) => {
  await page.goto('/does-not-exist')
  await expect(page.getByRole('heading', { name: /not found/i })).toBeVisible()
})

const PAGES = ['/dashboard', '/monitors', '/incidents', '/monitors/new']
const VIEWPORTS = [
  { name: 'desktop', width: 1366, height: 768 },
  { name: 'mobile', width: 375, height: 812 },
]

for (const viewport of VIEWPORTS) {
  for (const path of PAGES) {
    test(`a11y and layout: ${path} (${viewport.name})`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
      // Charts are lazy-loaded: wait until they are rendered so axe scans the final DOM.
      await page.waitForLoadState('networkidle')

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([])

      // No horizontal scroll of the whole page (tables may scroll inside their own container).
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
}
