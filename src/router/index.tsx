import { createBrowserRouter } from 'react-router-dom'

import RouteFallback from '@/components/RouteFallback'
import RemotePage from '@/features/remote/RemotePage'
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
      // 远程应用路由挂载在 /remote/*（由 remoteApp 的 RemoteRoutes 提供）
      { path: 'remote/*', element: <RemotePage /> },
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
