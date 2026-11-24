import { createBrowserRouter } from 'react-router-dom'

import RemoteLoading from '../components/RemoteLoading'
import RemoteNotFound from '../components/RemoteNotFound'
import RemoteLayout from '../layouts/RemoteLayout'

import { autoRoutes } from './autoRoutes'

/** 存在 _.page.tsx 时使用页面自己的通配路由，不再重复注册 404 */
const hasRootWildcard = autoRoutes.some((route) => route.path === '*')

/**
 * 远程应用的独立路由（用于 npm run dev:remote / preview:remote）。
 * 页面在 modules/remote/src/pages 下按约定自动注册。
 */
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RemoteLayout />,
    HydrateFallback: RemoteLoading,
    children: [
      ...autoRoutes,
      ...(hasRootWildcard ? [] : [{ path: '*', element: <RemoteNotFound /> }]),
    ],
  },
])
