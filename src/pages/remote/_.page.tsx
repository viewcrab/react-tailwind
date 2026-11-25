import {
  Component,
  lazy,
  Suspense,
  useContext,
  useMemo,
  type ErrorInfo,
  type ReactNode,
} from 'react'
import { NavLink, type Location } from 'react-router-dom'

import { KeepAlivePathContext } from '@/components/KeepAliveOutlet'

/** 通过 Module Federation 加载远程应用的路由集合 */
const RemoteRoutes = lazy(() => import('remoteApp/RemoteRoutes'))

const subNavItems = [
  { to: '/remote', label: '远程首页', end: true },
  { to: '/remote/about', label: '远程关于', end: false },
  { to: '/remote/list/1', label: '远程列表', end: false },
]

interface RemoteErrorBoundaryProps {
  children: ReactNode
}

interface RemoteErrorBoundaryState {
  error: Error | null
}

class RemoteErrorBoundary extends Component<
  RemoteErrorBoundaryProps,
  RemoteErrorBoundaryState
> {
  state: RemoteErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): RemoteErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[federation] 远程组件加载失败', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="card" data-testid="remote-error">
          <h3>远程应用未连接</h3>
          <p className="feature-card__desc">
            请先在另一个终端执行 <code>npm run dev:remote</code>
            启动 remoteApp（端口 5001），然后刷新页面。
          </p>
          <p className="feature-card__desc">
            错误信息：{this.state.error.message}
          </p>
        </div>
      )
    }

    return this.props.children
  }
}

export default function RemotePage() {
  // 宿主 KeepAlive 提供的缓存键：固定远程路由使用的 location，
  // 避免页面隐藏后跟随全局 location 重新匹配而被卸载。
  const keepAlivePath = useContext(KeepAlivePathContext)
  const remoteLocation = useMemo<Location | undefined>(
    () =>
      keepAlivePath
        ? {
            pathname: keepAlivePath,
            search: '',
            hash: '',
            state: null,
            key: keepAlivePath,
          }
        : undefined,
    [keepAlivePath],
  )

  return (
    <div className="page container">
      <span className="badge">Module Federation</span>
      <h1 className="section__title">远程组件</h1>
      <p className="section__desc">
        远程路由通过 <code>remoteApp/RemoteRoutes</code> 挂载在{' '}
        <code>/remote/*</code>
        ，页面内部的 Link 会自动带上前缀；同一套页面也可以直连
        remoteApp 的 5001 端口独立访问。
      </p>

      <nav className="nav" aria-label="远程应用路由">
        {subNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `nav__link${isActive ? ' is-active' : ''}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <Suspense fallback={<div className="card">远程组件加载中…</div>}>
        <RemoteErrorBoundary>
          <RemoteRoutes basePath="/remote" location={remoteLocation} />
        </RemoteErrorBoundary>
      </Suspense>
    </div>
  )
}
