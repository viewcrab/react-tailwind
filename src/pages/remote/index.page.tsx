import {
  Component,
  lazy,
  Suspense,
  type ErrorInfo,
  type ReactNode,
} from 'react'

/** 通过 Module Federation 从 remoteApp 按需加载 */
const RemoteWidget = lazy(() => import('remoteApp/RemoteWidget'))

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
  return (
    <div className="page container">
      <span className="badge">Module Federation</span>
      <h1 className="section__title">远程组件</h1>
      <p className="section__desc">
        下面的组件由独立的 remoteApp 暴露（
        <code>remoteApp/RemoteWidget</code>
        ），宿主在运行时通过 Module Federation 加载，两边共享 React 实例。
      </p>

      <Suspense fallback={<div className="card">远程组件加载中…</div>}>
        <RemoteErrorBoundary>
          <RemoteWidget />
        </RemoteErrorBoundary>
      </Suspense>
    </div>
  )
}
