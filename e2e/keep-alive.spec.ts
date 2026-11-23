import { expect, test } from '@playwright/test'

test('切换路由后首页组件状态保持不变', async ({ page }) => {
  await page.goto('/')

  const visibleSwatchNames = page.locator('.swatch:visible .swatch__name')
  await expect(visibleSwatchNames.first()).toHaveText('主色 Primary')

  // 首页点击色板会反转列表顺序（组件内部 state）
  await page.locator('.swatch:visible').first().click()
  await expect(visibleSwatchNames.first()).toHaveText('危险 Danger')

  const header = page.locator('.site-header')

  await header.getByRole('link', { name: '公司' }).click()
  await expect(
    page.getByRole('heading', { name: '公司列表' }),
  ).toBeVisible()

  await header.getByRole('link', { name: '首页' }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: /起点/ }),
  ).toBeVisible()

  // 返回后仍是修改过的顺序，说明页面没有被卸载重建
  await expect(visibleSwatchNames.first()).toHaveText('危险 Danger')
})
