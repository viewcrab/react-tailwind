import { expect, test } from '@playwright/test'

test('首页、关于页、公司页可通过导航访问', async ({ page }) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { level: 1, name: '从一个干净、可用的起点开始' }),
  ).toBeVisible()

  const header = page.locator('.site-header')

  await header.getByRole('link', { name: '关于' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(
    page.getByRole('heading', { name: '主题变量是怎么组织的' }),
  ).toBeVisible()

  await header.getByRole('link', { name: '公司' }).click()
  await expect(page).toHaveURL(/\/company$/)
  await expect(
    page.getByRole('heading', { name: '公司列表' }),
  ).toBeVisible()

  await page.getByRole('link', { name: '查看公司 42' }).click()
  await expect(page).toHaveURL(/\/company\/42$/)
  await expect(page.getByText(/当前 id：/)).toContainText('42')
})

test('动态路由可直接访问', async ({ page }) => {
  await page.goto('/new/list/9')

  await expect(
    page.getByRole('heading', { name: '新闻详情' }),
  ).toBeVisible()
  await expect(page.getByText(/当前 id：/)).toContainText('9')
})

test('未知路由显示 404 并可返回首页', async ({ page }) => {
  await page.goto('/does-not-exist')

  await expect(
    page.getByRole('heading', { name: '页面不存在' }),
  ).toBeVisible()

  await page.locator('.not-found').getByRole('link', { name: '返回首页' }).click()
  await expect(page).toHaveURL(/\/$/)
  await expect(
    page.getByRole('heading', { level: 1, name: /起点/ }),
  ).toBeVisible()
})
