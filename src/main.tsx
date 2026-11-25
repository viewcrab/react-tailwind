import { StrictMode } from 'react'
import { Provider } from 'react-redux'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'

import { router } from '@/router'
import { store } from '@/store'
import AntdThemeProvider from '@/theme/AntdThemeProvider'
import { initTheme } from '@/theme/theme'

import '@shared/styles/global.css'

initTheme()

const container = document.getElementById('root')

if (!container) {
  throw new Error('找不到 #root 挂载节点')
}

createRoot(container).render(
  <StrictMode>
    <Provider store={store}>
      <AntdThemeProvider>
        <RouterProvider router={router} />
      </AntdThemeProvider>
    </Provider>
  </StrictMode>,
)
