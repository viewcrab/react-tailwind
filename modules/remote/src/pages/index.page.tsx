import { RemoteLink } from '../remote-base'

import RemoteWidget from '../RemoteWidget'

const navStyle = {
  display: 'flex',
  flexWrap: 'wrap' as const,
  gap: '8px',
}

const primaryLinkStyle = {
  padding: '8px 16px',
  borderRadius: '10px',
  background: '#2563eb',
  color: '#ffffff',
  fontSize: '14px',
  fontWeight: 600,
  textDecoration: 'none',
}

const ghostLinkStyle = {
  padding: '8px 16px',
  borderRadius: '10px',
  border: '1px solid #e2e8f0',
  background: '#ffffff',
  color: '#0f172a',
  fontSize: '14px',
  fontWeight: 500,
  textDecoration: 'none',
}

export default function RemoteHomePage() {
  return (
    <>
      <h1 style={{ margin: 0, fontSize: '28px' }}>远程应用</h1>
      <p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>
        这是 remoteApp 的独立页面（端口 5001），路由规则与宿主一致，复用
        <code> shared/routePath.ts </code>
        自动生成。下面的组件同时通过 Module Federation 暴露给宿主。
      </p>

      <nav aria-label="远程页面快速导航" style={navStyle}>
        <RemoteLink to="/about" style={primaryLinkStyle}>
          查看路由说明
        </RemoteLink>
        <RemoteLink to="/list/1" style={ghostLinkStyle}>
          打开列表 1
        </RemoteLink>
        <RemoteLink to="/list/2" style={ghostLinkStyle}>
          打开列表 2
        </RemoteLink>
      </nav>

      <RemoteWidget />
    </>
  )
}
