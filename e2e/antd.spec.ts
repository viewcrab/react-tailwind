import { expect, test } from '@playwright/test'

async function resolveCssVar(
  page: import('@playwright/test').Page,
  name: string,
) {
  return page.evaluate((varName) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${varName})`
    document.body.appendChild(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, name)
}

test('Ant Design 主题与站点主题联动', async ({ page }) => {
  await page.goto('/antd')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Ant Design' }),
  ).toBeVisible()

  const primaryButton = page.locator('.ant-btn-primary').first()
  const card = page.locator('.ant-card').first()
  await expect(primaryButton).toBeVisible()

  // 浅色主题：按钮主色、卡片背景来自站点 CSS 变量
  const lightPrimary = await resolveCssVar(page, '--color-primary')
  const lightSurface = await resolveCssVar(page, '--color-surface')
  await expect
    .poll(() =>
      primaryButton.evaluate((el) => getComputedStyle(el).backgroundColor),
    )
    .toBe(lightPrimary)
  await expect
    .poll(() => card.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe(lightSurface)

  // 通过站点顶部按钮切换深色主题
  await page.getByRole('button', { name: '切换到深色主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  // 深色主题：卡片背景来自深色 --color-surface；主色由 antd darkAlgorithm 派生，
  // 与浅色不同即可（antd 会对 seed 色做暗色映射）
  const darkSurface = await resolveCssVar(page, '--color-surface')
  await expect
    .poll(() => card.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe(darkSurface)

  const darkPrimary = await primaryButton.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  )
  expect(darkPrimary).not.toBe(lightPrimary)

  // antd App / message 上下文可用
  await page.getByRole('button', { name: '主要按钮' }).click()
  await expect(page.locator('.ant-message-notice')).toContainText(
    'Ant Design 与站点主题已联动',
  )
})
