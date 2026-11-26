import { expect, test } from '@playwright/test'

test('布局面板：悬浮设置、实时修改、添加子节点与持久化', async ({ page }) => {
  await page.goto('/layout-demo')

  await expect(
    page.getByRole('heading', { level: 1, name: '自定义布局面板' }),
  ).toBeVisible()

  const nodes = page.locator('[data-node-id]')
  await expect(nodes).toHaveCount(5)

  // 根变量 {{title}} 已插值渲染
  await expect(page.locator('.lnp-root').getByText('示例标题')).toBeVisible()

  // 悬浮左侧嵌套容器，工具条出现
  const left = page.locator('.lnp-node:not(.lnp-node--root)').first()
  await left.hover()
  await expect(left).toHaveAttribute('data-hovered', 'true')

  const toolbar = left.locator(':scope > .lnp-node__toolbar')
  await expect(toolbar).toHaveAttribute('data-visible', 'true')

  // 齿轮打开属性抽屉，切换方向为 row
  await toolbar.getByRole('button', { name: '设置' }).click()
  await expect(page.getByText('Flex 容器 属性')).toBeVisible()

  await page.getByText('横向 row').click()
  await expect
    .poll(() => left.evaluate((el) => (el as HTMLElement).style.flexDirection))
    .toBe('row')

  // 两轴对齐（antd Select，限定在属性抽屉内，避免命中页面里的其他 Select）
  await page.locator('.ant-drawer .ant-select').first().click()
  await page
    .locator('.ant-select-dropdown')
    .getByText('居中 center')
    .click()
  await expect
    .poll(() => left.evaluate((el) => getComputedStyle(el).justifyContent))
    .toBe('center')

  // 背景色（原生取色器 + HEX 输入）
  await page.locator('.lnp-settings__color-text').first().fill('#ff0000')
  await expect
    .poll(() => left.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgb(255, 0, 0)')

  // rgba 透明度
  await page
    .locator('.lnp-settings__color-text')
    .first()
    .fill('rgba(255, 0, 0, 0.5)')
  await expect
    .poll(() => left.evaluate((el) => getComputedStyle(el).backgroundColor))
    .toBe('rgba(255, 0, 0, 0.5)')

  // 直接输入文字
  await page.getByPlaceholder('留空则不显示文字').fill('示例文字')
  await expect(left.getByText('示例文字')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.getByText('Flex 容器 属性')).toBeHidden()

  // 预览：只读展示当前组件内容，不带编辑态 UI
  await left.hover({ position: { x: 4, y: 4 } })
  await left
    .locator(':scope > .lnp-node__toolbar')
    .getByRole('button', { name: '预览' })
    .click()

  const previewModal = page.locator('.ant-modal')
  await expect(previewModal.getByText('Flex 容器 预览')).toBeVisible()
  await expect(previewModal.getByText('示例文字')).toBeVisible()
  await expect(previewModal.locator('.lnp-node')).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(previewModal).toBeHidden()

  // 空容器添加子节点
  const emptyNode = page.locator('.lnp-node:has(> .lnp-node__empty)').first()
  await emptyNode.hover()
  await emptyNode
    .locator(':scope > .lnp-node__toolbar')
    .getByRole('button', { name: '添加子节点' })
    .click()
  await page.locator('.ant-dropdown').getByText('Flex 容器').click()
  await expect(nodes).toHaveCount(6)

  // 删除含子组件的节点会先提示；取消后不删除
  await left.hover({ position: { x: 4, y: 4 } })
  await left
    .locator(':scope > .lnp-node__toolbar')
    .getByRole('button', { name: '删除' })
    .click()
  await expect(page.getByText('删除该组件？')).toBeVisible()
  await page.getByRole('button', { name: /取\s*消/ }).click()
  await expect(page.getByText('删除该组件？')).toBeHidden()
  await expect(nodes).toHaveCount(6)

  // 刷新后仍保留（localStorage）
  await page.reload()
  await expect(page.locator('[data-node-id]')).toHaveCount(6)

  // 重置回演示默认树
  await page.getByRole('button', { name: '重置布局' }).click()
  await expect(page.locator('[data-node-id]')).toHaveCount(5)
})
