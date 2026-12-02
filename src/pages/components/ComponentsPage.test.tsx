import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import ComponentsPage from './index.page'

describe('ComponentsPage smoke', () => {
  it('renders categories and config table docs', async () => {
    const user = userEvent.setup()
    render(<ComponentsPage />)

    expect(screen.getAllByText('业务组件').length).toBeGreaterThan(0)
    expect(screen.getAllByText('配置table').length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { name: '配置table' })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /属性/ }))
    expect(screen.getByText('ListTable 组件属性')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /使用实例/ }))
    expect(screen.getByText(/基础用法/)).toBeInTheDocument()
    expect(
      screen.getByText(/点击 \/ 拖动选中统计：selectionSummary/),
    ).toBeInTheDocument()

    // 示例代码默认折叠，点击「查看代码」后展开
    const codeToggles = screen.getAllByText('查看代码')
    expect(codeToggles).toHaveLength(3)
    expect(document.querySelector('.components-page__code pre')).toBeNull()

    await user.click(codeToggles[0])
    expect(
      document.querySelector('.components-page__code pre'),
    ).toHaveTextContent('const columns')
  })
})
