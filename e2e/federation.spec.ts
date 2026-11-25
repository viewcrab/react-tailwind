import { expect, test } from '@playwright/test'

test('宿主通过 Module Federation 加载远程组件', async ({ page }) => {
  await page.goto('/remote')

  await expect(
    page.getByRole('heading', { name: '远程组件 RemoteWidget' }),
  ).toBeVisible()

  const counter = page.getByRole('button', { name: /点击次数：0/ })
  await counter.click()
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()
})

test('宿主内嵌远程路由，Link 跳转自动带 /remote 前缀', async ({ page }) => {
  await page.goto('/remote')

  await expect(page.getByRole('heading', { name: '远程应用' })).toBeVisible()

  await page.getByRole('link', { name: '查看路由说明' }).click()
  await expect(page).toHaveURL(/\/remote\/about$/)
  await expect(
    page.getByRole('heading', { name: '关于远程路由' }),
  ).toBeVisible()

  await page
    .getByRole('link', { name: /pages\/list\/\[id\]\.page\.tsx/ })
    .click()
  await expect(page).toHaveURL(/\/remote\/list\/1$/)
  await expect(
    page.getByRole('heading', { name: '列表详情' }),
  ).toBeVisible()
  // 宿主 KeepAlive 会保留之前访问过的 /remote 页面，这里只检查当前可见页面
  await expect(
    page.locator('p:visible').filter({ hasText: '当前 id：' }),
  ).toContainText('1')

  // 宿主提供的远程子导航
  await page.getByRole('link', { name: '远程关于' }).click()
  await expect(page).toHaveURL(/\/remote\/about$/)
})

test('宿主内嵌远程路由切换后状态保留（宿主 KeepAlive）', async ({ page }) => {
  await page.goto('/remote')

  await page.getByRole('button', { name: /点击次数：0/ }).click()
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()

  // 远程页面内部的 RemoteLink 往返
  await page.getByRole('link', { name: '查看路由说明' }).click()
  await expect(page).toHaveURL(/\/remote\/about$/)
  await page.getByRole('link', { name: '返回远程首页' }).click()
  await expect(page).toHaveURL(/\/remote$/)
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()

  // 宿主子导航往返
  await page.getByRole('link', { name: '远程关于', exact: true }).click()
  await expect(page).toHaveURL(/\/remote\/about$/)
  await page.getByRole('link', { name: '远程首页', exact: true }).click()
  await expect(page).toHaveURL(/\/remote$/)
  await expect(
    page.getByRole('button', { name: /点击次数：1/ }),
  ).toBeVisible()
})

test('宿主内嵌的远程路由未匹配时显示远程 404', async ({ page }) => {
  await page.goto('/remote/not-exist')

  await expect(
    page.getByRole('heading', { name: '页面不存在' }),
  ).toBeVisible()
})
