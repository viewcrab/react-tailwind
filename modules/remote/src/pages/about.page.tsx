import { RemoteLink } from '../remote-base'

const routes = [
  { file: 'pages/index.page.tsx', path: '/', to: '/' },
  { file: 'pages/about.page.tsx', path: '/about', to: '/about' },
  { file: 'pages/list/[id].page.tsx', path: '/list/:id', to: '/list/1' },
]

export default function RemoteAboutPage() {
  return (
    <>
      <h1 style={{ margin: 0, fontSize: '28px' }}>关于远程路由</h1>
      <p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>
        远程应用的自动路由与宿主使用同一套纯函数（
        <code>shared/routePath.ts</code>
        ），新增页面只需在 <code>modules/remote/src/pages</code> 下创建
        <code> *.page.tsx</code> 文件。点击下面的路由即可跳转：
      </p>
      <ul
        style={{
          margin: 0,
          padding: 0,
          listStyle: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
        }}
      >
        {routes.map((route) => (
          <li key={route.path}>
            <RemoteLink
              to={route.to}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '16px',
                padding: '12px 16px',
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                fontSize: '14px',
                color: '#0f172a',
                textDecoration: 'none',
              }}
            >
              <code>{route.file}</code>
              <code style={{ color: '#2563eb' }}>{route.path}</code>
            </RemoteLink>
          </li>
        ))}
      </ul>
      <div>
        <RemoteLink
          to="/"
          style={{
            display: 'inline-block',
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#0f172a',
            fontSize: '14px',
            textDecoration: 'none',
          }}
        >
          返回远程首页
        </RemoteLink>
      </div>
    </>
  )
}
