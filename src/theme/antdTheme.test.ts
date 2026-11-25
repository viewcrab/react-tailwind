import { theme as antdTheme } from 'antd'
import { beforeEach, describe, expect, it } from 'vitest'

import { createAntdTheme } from './antdTheme'

beforeEach(() => {
  document.body.innerHTML = ''
  document.documentElement.dataset.theme = 'light'
  // jsdom 不加载 tokens.css，这里给主色一个具体值，避免走 var() 解析
  document.documentElement.style.setProperty('--color-primary', '#2563eb')
})

describe('createAntdTheme', () => {
  it('浅色主题映射站点令牌并使用默认算法', () => {
    const config = createAntdTheme('light')

    expect(config.algorithm).toBe(antdTheme.defaultAlgorithm)
    expect(config.token?.colorPrimary).toBe('#2563eb')
    expect(config.token?.colorBgContainer).toBe('#ffffff')
    expect(config.token?.colorText).toBe('#0f172a')
    expect(config.token?.colorBorder).toBe('#e2e8f0')
    expect(config.token?.borderRadius).toBe(10)
  })

  it('深色主题使用 darkAlgorithm 与深色令牌', () => {
    document.documentElement.dataset.theme = 'dark'
    document.documentElement.style.setProperty('--color-primary', '#60a5fa')

    const config = createAntdTheme('dark')

    expect(config.algorithm).toBe(antdTheme.darkAlgorithm)
    expect(config.token?.colorPrimary).toBe('#60a5fa')
    expect(config.token?.colorBgContainer).toBe('#111a2e')
    expect(config.token?.colorText).toBe('#e2e8f0')
  })
})
