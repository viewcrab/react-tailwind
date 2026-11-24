import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'

import { router } from './router'

const container = document.getElementById('root')

if (!container) {
  throw new Error('找不到 #root 挂载节点')
}

document.body.style.margin = '0'

createRoot(container).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
