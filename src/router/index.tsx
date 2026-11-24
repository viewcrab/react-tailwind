import { createBrowserRouter } from 'react-router-dom'

import RouteFallback from '@/components/RouteFallback'
import RootLayout from '@/layouts/RootLayout'

import { autoRoutes } from './autoRoutes'

/** 页面里存在 _.page.tsx 时，自动路由已经包含根级通配符，不再重复注册 404 */
const hasRootWildcard = autoRoutes.some((route) => route.path === '*')

/**
 * src/pages 下的 *.page.tsx 会自动注册为路由，详见 ./autoRoutes.ts。
 * 未匹配到的地址走 404（若存在 _.page.tsx，则使用页面自己的通配路由）。
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    HydrateFallback: RouteFallback,
    children: [
      // 远程应用路由挂载在 /remote/*（由 remoteApp 的 RemoteRoutes 提供）
      // { path: 'remote/*', element: <RemotePage /> },
      ...autoRoutes,
      ...(hasRootWildcard
        ? []
        : [
            {
              path: '*',
              lazy: () =>
                import('@/components/NotFoundPage').then((m) => ({
                  Component: m.default,
                })),
            },
          ]),
    ],
  },
])
