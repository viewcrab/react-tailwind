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
