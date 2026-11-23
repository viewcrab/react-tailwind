import { createBrowserRouter } from 'react-router-dom'

import RouteFallback from '@/components/RouteFallback'
import RootLayout from '@/layouts/RootLayout'

import { autoRoutes } from './autoRoutes'

/**
 * src/pages 下的 *.page.tsx 会自动注册为路由，详见 ./autoRoutes.ts。
 * 未匹配到的地址走 404。
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    HydrateFallback: RouteFallback,
    children: [
      ...autoRoutes,
      {
        path: '*',
        lazy: () =>
          import('@/components/NotFoundPage').then((m) => ({
            Component: m.default,
          })),
      },
    ],
  },
])
