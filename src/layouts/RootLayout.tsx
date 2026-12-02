import { NavLink } from 'react-router-dom'

import KeepAliveOutlet from '@/components/KeepAliveOutlet'
import { useTheme } from '@/theme/theme'

const navItems = [
  { to: '/', label: '首页', end: true },
  { to: '/company', label: '公司', end: false },
  { to: '/remote', label: '远程组件', end: false },
  { to: '/antd', label: '组件库', end: false },
  { to: '/layout-demo', label: '布局面板', end: false },
  { to: '/components', label: '组件文档', end: false },
  { to: '/rag', label: 'RAG知识库', end: false },
  { to: '/about', label: '关于', end: false },
]

export default function RootLayout() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header__inner">
          <NavLink to="/" className="brand">
            <span className="brand__mark" aria-hidden="true">
              R
            </span>
            <span className="brand__name">React Starter</span>
          </NavLink>

          <nav className="nav" aria-label="主导航">
            {navItems.map((item) => (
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

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
            title={theme === 'dark' ? '切换到浅色主题' : '切换到深色主题'}
          >
            {theme === 'dark' ? '🌙' : '☀️'}
          </button>
        </div>
      </header>

      <main className="site-main">
        <KeepAliveOutlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          Built with React + Vite + TypeScript · 样式基于 CSS 变量
        </div>
      </footer>
    </div>
  )
}
