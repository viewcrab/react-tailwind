import { RemoteLink } from '../remote-base'

export default function RemoteNotFound() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <h1 style={{ margin: 0, fontSize: '28px' }}>页面不存在</h1>
      <p style={{ margin: 0, color: '#475569' }}>
        远程应用没有匹配到当前路由。
      </p>
      <div>
        <RemoteLink to="/" style={{ color: '#2563eb' }}>
          返回远程首页
        </RemoteLink>
      </div>
    </div>
  )
}
