import { App as AntdApp, ConfigProvider } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { useMemo, type ReactNode } from 'react'

import { createAntdTheme } from './antdTheme'
import { useTheme } from './theme'

interface AntdThemeProviderProps {
  children: ReactNode
}

/**
 * 让 Ant Design 跟随项目的浅色 / 深色主题。
 * 设计令牌来自 shared/styles/tokens.css，切换主题时重新生成 antd token。
 */
export default function AntdThemeProvider({
  children,
}: AntdThemeProviderProps) {
  const { theme } = useTheme()
  const themeConfig = useMemo(() => createAntdTheme(theme), [theme])

  return (
    <ConfigProvider locale={zhCN} theme={themeConfig}>
      <AntdApp>{children}</AntdApp>
    </ConfigProvider>
  )
}
