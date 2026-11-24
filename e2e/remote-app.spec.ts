import { expect, test } from '@playwright/test'

const REMOTE_URL = 'http://127.0.0.1:5001'

test('远程应用独立路由与导航', async ({ page }) => {
  await page.goto(`${REMOTE_URL}/`)

  await expect(page.getByRole('heading', { name: '远程应用' })).toBeVisible()

  await page.getByRole('link', { name: '关于' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(
    page.getByRole('heading', { name: '关于远程路由' }),
  ).toBeVisible()

  await page.getByRole('link', { name: '列表' }).click()
  await expect(page).toHaveURL(/\/list\/1$/)
  await expect(
    page.getByRole('heading', { name: '列表详情' }),
  ).toBeVisible()
})

test('远程动态路由可直接访问', async ({ page }) => {
  await page.goto(`${REMOTE_URL}/list/42`)

  await expect(
    page.getByRole('heading', { name: '列表详情' }),
  ).toBeVisible()
  await expect(page.getByText(/当前 id：/)).toContainText('42')
})
