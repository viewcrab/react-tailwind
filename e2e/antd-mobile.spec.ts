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

test('antd-mobile 主题与站点主题联动', async ({ page }) => {
  await page.goto('/mobile')

  await expect(
    page.getByRole('heading', { level: 1, name: 'Ant Design Mobile' }),
  ).toBeVisible()

  const primaryButton = page.locator('.adm-button-primary').first()
  const card = page.locator('.adm-card').first()
  await expect(primaryButton).toBeVisible()

  // 浅色：按钮主色、卡片背景来自站点 CSS 变量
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

  // 切换深色主题
  await page.getByRole('button', { name: '切换到深色主题' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  const darkPrimary = await resolveCssVar(page, '--color-primary')
  const darkSurface = await resolveCssVar(page, '--color-surface')
  await expect
    .poll(() =>
      primaryButton.evaluate((el) => getComputedStyle(el).backgroundColor),
    )
    .toBe(darkPrimary)
  await expect
    .poll(() => card.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe(darkSurface)

  // Toast 上下文可用
  await page.getByRole('button', { name: '主要按钮' }).click()
  await expect(
    page.getByText('antd-mobile 与站点主题已联动'),
  ).toBeVisible()
})
