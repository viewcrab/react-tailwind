import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from 'antd'
import { afterEach, describe, expect, it, vi } from 'vitest'

import RagPage from './index.page'

describe('RagPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    window.localStorage.clear()
  })

  it('渲染 RAG 知识库页面，连接失败时给出提示', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    )

    render(
      <App>
        <RagPage />
      </App>,
    )

    expect(
      screen.getByRole('heading', { name: 'RAG 知识库' }),
    ).toBeInTheDocument()
    expect(screen.getByText('上传并切分文档')).toBeInTheDocument()
    expect(screen.getByText('切分预览')).toBeInTheDocument()
    expect(screen.getByText('语义检索')).toBeInTheDocument()
    expect(
      await screen.findByText('无法连接 RAG 服务'),
    ).toBeInTheDocument()

    // 切换到图片上传拆分页签
    const user = userEvent.setup()
    await user.click(screen.getByRole('tab', { name: /图片上传拆分/ }))
    expect(
      await screen.findByText('上传图片（绑定 id）'),
    ).toBeInTheDocument()
    expect(screen.getByText('按 id / 上传图片查询')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '上传图片向量搜索' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '文字搜图' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '重建图片向量' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '重建图片描述' }),
    ).toBeInTheDocument()
    expect(screen.getByText('最近入库图片')).toBeInTheDocument()
  }, 20000)
})
