import { Suspense, type CSSProperties } from 'react'

import KeepAliveOutlet from '../components/KeepAliveOutlet'
import RemoteLoading from '../components/RemoteLoading'
import { RemoteNavLink } from '../remote-base'

const navItems = [
  { to: '/', label: '首页', end: true },
  { to: '/about', label: '关于', end: false },
  { to: '/list/1', label: '列表', end: false },
]

const shellStyle: CSSProperties = {
  minHeight: '100vh',
  background: '#f3f5f9',
  color: '#0f172a',
  fontFamily:
    "'Inter', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', system-ui, sans-serif",
}

const headerStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '16px',
  padding: '0 24px',
  height: '56px',
  background: '#ffffff',
  borderBottom: '1px solid #e2e8f0',
}

const navStyle: CSSProperties = {
  display: 'flex',
  gap: '4px',
}

function linkStyle(isActive: boolean): CSSProperties {
  return {
    padding: '8px 14px',
    borderRadius: '9999px',
    fontSize: '14px',
    fontWeight: 500,
    textDecoration: 'none',
    color: isActive ? '#2563eb' : '#475569',
    background: isActive ? '#eff6ff' : 'transparent',
  }
}

export default function RemoteLayout() {
  return (
    <div style={shellStyle}>
      <header style={headerStyle}>
        <strong style={{ fontSize: '16px' }}>remoteApp</strong>
        <nav style={navStyle} aria-label="远程应用导航">
          {navItems.map((item) => (
            <RemoteNavLink
              key={item.to}
              to={item.to}
              end={item.end}
              style={({ isActive }) => linkStyle(isActive)}
            >
              {item.label}
            </RemoteNavLink>
          ))}
        </nav>
      </header>

      <main
        style={{
          maxWidth: '760px',
          margin: '0 auto',
          padding: '32px 24px 64px',
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
        }}
      >
        <Suspense fallback={<RemoteLoading />}>
          <KeepAliveOutlet />
        </Suspense>
      </main>
    </div>
  )
}
