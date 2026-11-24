import { useRoutes, type RouteObject } from 'react-router-dom'

import RemoteNotFound from './components/RemoteNotFound'
import { RemoteBaseProvider } from './remote-base'
import { autoRoutes } from './router/autoRoutes'

/** 存在 _.page.tsx 时使用页面自己的通配路由 */
const hasRootWildcard = autoRoutes.some((route) => route.path === '*')

const routes: RouteObject[] = [
  ...autoRoutes,
  ...(hasRootWildcard ? [] : [{ path: '*', element: <RemoteNotFound /> }]),
]

interface RemoteRoutesProps {
  /** 在宿主中的挂载前缀，如 /remote；独立运行时留空 */
  basePath?: string
}

/**
 * 暴露给宿主的远程路由集合。
 * 宿主在 `/remote/*` 路由下渲染本组件，远程页面内的 Link 会自动带上 basePath。
 */
export default function RemoteRoutes({ basePath = '' }: RemoteRoutesProps) {
  const element = useRoutes(routes)

  return <RemoteBaseProvider basePath={basePath}>{element}</RemoteBaseProvider>
}
