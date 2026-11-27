import { expect, test } from '@playwright/test'

test('布局面板：点击设置、实时修改、添加子节点与持久化', async ({ page }) => {
  await page.goto('/layout-demo')

  await expect(
    page.getByRole('heading', { level: 1, name: '自定义布局面板' }),
  ).toBeVisible()

  const nodes = page.locator('[data-node-id]')
  await expect(nodes).toHaveCount(5)

  // 根变量 {{title}} 已插值渲染
  await expect(page.locator('.lnp-root').getByText('示例标题')).toBeVisible()

  // 悬浮只显示描边，工具条需要点击选中后才出现
  const left = page.locator('.lnp-node:not(.lnp-node--root)').first()
  const toolbar = left.locator(':scope > .lnp-node__toolbar')
  await left.hover()
  await expect(left).toHaveAttribute('data-hovered', 'true')
  await expect(toolbar).not.toHaveAttribute('data-visible', 'true')

  await left.click()
  await expect(left).toHaveAttribute('data-selected', 'true')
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
  await left.getByText('示例文字').click()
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
  await emptyNode.click()
  await emptyNode
    .locator(':scope > .lnp-node__toolbar')
    .getByRole('button', { name: '添加子节点' })
    .click()
  await page.locator('.ant-dropdown').getByText('Flex 容器').click()
  await expect(nodes).toHaveCount(6)

  // 删除含子组件的节点会先提示；取消后不删除
  await left.getByText('示例文字').click()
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

test('右键查看组件层级并选中父级', async ({ page }) => {
  await page.goto('/layout-demo')

  const left = page.locator('.lnp-node:not(.lnp-node--root)').first()
  const leftTop = left.locator('.lnp-node').first()

  await leftTop.click({ button: 'right' })

  const items = page.getByRole('menuitem')
  await expect(items).toHaveCount(3)
  await expect(items.first()).toContainText('根布局')

  // 顺序：根布局 → left → leftTop，点击第二项选中 left
  await items.nth(1).click()
  await expect(left).toHaveAttribute('data-selected', 'true')
  await expect(
    left.locator(':scope > .lnp-node__toolbar'),
  ).toHaveAttribute('data-visible', 'true')
})

test('拖动缩放手柄修改 flex 宽高', async ({ page }) => {
  await page.goto('/layout-demo')

  const left = page.locator('.lnp-node:not(.lnp-node--root)').first()
  await left.click()

  const handle = left.locator(':scope > .lnp-node__resize-handle')
  await expect(handle).toBeVisible()

  const before = await left.boundingBox()
  const handleBox = await handle.boundingBox()
  if (!before || !handleBox) {
    throw new Error('无法获取节点或手柄尺寸')
  }

  await page.mouse.move(
    handleBox.x + handleBox.width / 2,
    handleBox.y + handleBox.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    handleBox.x + handleBox.width / 2 + 60,
    handleBox.y + handleBox.height / 2 + 40,
    { steps: 5 },
  )
  await page.mouse.up()

  const after = await left.boundingBox()
  expect(after).not.toBeNull()
  expect(after!.width).toBeGreaterThan(before.width + 30)
  expect(after!.height).toBeGreaterThan(before.height + 20)

  // 属性面板同步显示新的宽度
  await left
    .locator(':scope > .lnp-node__toolbar')
    .getByRole('button', { name: '设置' })
    .click()
  const widthField = page
    .locator('.lnp-settings__field')
    .filter({ hasText: '宽度（px）' })
    .locator('input')
  const widthValue = Number(await widthField.inputValue())
  expect(widthValue).toBeGreaterThan(before.width + 30)
})
