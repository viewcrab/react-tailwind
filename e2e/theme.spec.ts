import { expect, test } from '@playwright/test'

test('切换深色主题并在刷新后保持', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')

  await page.getByRole('button', { name: '切换到深色主题' }).click()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(
    page.getByRole('button', { name: '切换到浅色主题' }),
  ).toBeVisible()

  await page.reload()

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})
