import { expect, test } from '@playwright/test'
import { resolve } from 'node:path'

const leaf = resolve('public', 'leaf-cover.webp')

test('predictions persist across routes and reloads', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Crop health overview' })).toBeVisible()
  await page.getByRole('link', { name: 'Analyze a leaf' }).click()
  await page.getByLabel('Leaf image').setInputFiles(leaf)
  await expect(page.getByAltText('Selected leaf preview')).toBeVisible()
  await page.getByRole('button', { name: 'Analyze image' }).click()
  await expect(page.getByText('Model score', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Prediction history' }).click()
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.reload()
  await expect(page.getByRole('row')).toHaveCount(2)
  await page.getByRole('link', { name: 'Model performance' }).click()
  await expect(page.getByRole('heading', { name: 'Model performance' })).toBeVisible()
  await page.getByRole('link', { name: 'Prediction history' }).click()
  await page.getByRole('button', { name: 'Clear history' }).click()
  await page.getByRole('button', { name: 'Clear predictions' }).click()
  await expect(page.getByText('No predictions yet')).toBeVisible()
})

test('invalid files and an unavailable service show actionable errors', async ({ page }) => {
  await page.goto('/detection')
  await page.getByLabel('Leaf image').setInputFiles({ name: 'leaf.txt', mimeType: 'text/plain', buffer: Buffer.from('leaf') })
  await expect(page.getByRole('alert')).toContainText('Choose a JPEG')
  await page.route('**/api/v1/predict', route => route.fulfill({
    status: 503,
    json: { code: 'model_unavailable', message: 'The model release is unavailable.', request_id: 'test' },
  }))
  await page.getByLabel('Leaf image').setInputFiles(leaf)
  await page.getByRole('button', { name: 'Analyze image' }).click()
  await expect(page.getByRole('alert')).toContainText('model release is unavailable')
})

test('dashboard fits a small viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Analyze a leaf' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
