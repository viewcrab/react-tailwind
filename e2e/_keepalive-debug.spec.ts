import { test } from '@playwright/test'

const REMOTE = 'http://127.0.0.1:5001'

async function counterText(page: import('@playwright/test').Page) {
  const visible = page.locator('button:visible').filter({ hasText: /点击次数/ })
  return (await visible.first().textContent()) ?? 'none'
}

test('standalone browser back/forward', async ({ page }) => {
  await page.goto(`${REMOTE}/`)
  await page.getByRole('button', { name: /点击次数：0/ }).click()
  console.log('after click:', await counterText(page))

  await page.getByRole('link', { name: '列表', exact: true }).click()
  await page.goBack()
  console.log('after browser back:', await counterText(page))

  await page.goForward()
  await page.goBack()
  console.log('after forward+back:', await counterText(page))

  await page.goto(`${REMOTE}/list/1`)
  await page.goto(`${REMOTE}/`)
  console.log('after full reload/url:', await counterText(page))
})

test('embedded browser back/forward', async ({ page }) => {
  await page.goto('/remote')
  await page.getByRole('button', { name: /点击次数：0/ }).click()

  await page.getByRole('link', { name: '远程关于' }).click()
  await page.goBack()
  console.log('embedded after back:', await counterText(page))

  await page.goForward()
  await page.goBack()
  console.log('embedded after forward+back:', await counterText(page))
})
