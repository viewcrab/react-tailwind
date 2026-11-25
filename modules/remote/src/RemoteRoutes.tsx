import {
  useRoutes,
  type Location,
  type RouteObject,
} from 'react-router-dom'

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
  /**
   * 固定用于路由匹配的 location（宿主 KeepAlive 传入缓存键对应的地址）。
   * 页面被隐藏后不会再跟随全局 location 重新匹配。
   */
  location?: Location
}

/**
 * 暴露给宿主的远程路由集合。
 * 宿主在 `/remote/*` 路由下渲染本组件，远程页面内的 Link 会自动带上 basePath。
 */
export default function RemoteRoutes({
  basePath = '',
  location,
}: RemoteRoutesProps) {
  const element = useRoutes(routes, location)

  return <RemoteBaseProvider basePath={basePath}>{element}</RemoteBaseProvider>
}
