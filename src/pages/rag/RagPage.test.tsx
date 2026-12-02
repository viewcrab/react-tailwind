import { render, screen } from '@testing-library/react'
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
  })
})
