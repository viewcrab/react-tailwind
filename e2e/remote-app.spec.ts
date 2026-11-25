import { expect, test } from '@playwright/test'

const REMOTE_URL = 'http://127.0.0.1:5001'

test('远程应用独立路由与导航', async ({ page }) => {
  await page.goto(`${REMOTE_URL}/`)

  await expect(page.getByRole('heading', { name: '远程应用' })).toBeVisible()

  // 页面内的 Link 跳转
  await page.getByRole('link', { name: '查看路由说明' }).click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(
    page.getByRole('heading', { name: '关于远程路由' }),
  ).toBeVisible()

  // 关于页中把路由列表渲染成 Link
  await page
    .getByRole('link', { name: /pages\/list\/\[id\]\.page\.tsx/ })
    .click()
  await expect(page).toHaveURL(/\/list\/1$/)
  await expect(
    page.getByRole('heading', { name: '列表详情' }),
  ).toBeVisible()

  // 顶部导航的 NavLink 跳转
  await page.getByRole('link', { name: '关于' }).click()
  await expect(page).toHaveURL(/\/about$/)
})

test('远程应用切换路由后组件状态保留', async ({ page }) => {
  await page.goto(`${REMOTE_URL}/`)

  await page.getByRole('button', { name: /点击次数：0/ }).click()
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()

  await page.getByRole('link', { name: '查看路由说明' }).click()
  await expect(
    page.getByRole('heading', { name: '关于远程路由' }),
  ).toBeVisible()

  await page.getByRole('link', { name: '返回远程首页' }).click()
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()
})

test('远程动态路由可直接访问', async ({ page }) => {
  await page.goto(`${REMOTE_URL}/list/42`)

  await expect(
    page.getByRole('heading', { name: '列表详情' }),
  ).toBeVisible()
  await expect(page.getByText(/当前 id：/)).toContainText('42')
})
