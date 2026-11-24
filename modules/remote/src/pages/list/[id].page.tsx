import { useParams } from 'react-router-dom'

import { RemoteLink } from '../../remote-base'

export default function RemoteListDetailPage() {
  const { id } = useParams()

  return (
    <>
      <h1 style={{ margin: 0, fontSize: '28px' }}>列表详情</h1>
      <p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>
        文件：<code>modules/remote/src/pages/list/[id].page.tsx</code>
        ，自动生成路由 <code>/list/:id</code>，当前 id：
        <code style={{ color: '#2563eb' }}>{id}</code>
      </p>
      <div style={{ display: 'flex', gap: '8px' }}>
        <RemoteLink
          to="/list/1"
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            background: '#2563eb',
            color: '#ffffff',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          列表 1
        </RemoteLink>
        <RemoteLink
          to="/list/2"
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#0f172a',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          列表 2
        </RemoteLink>
        <RemoteLink
          to="/"
          style={{
            padding: '8px 16px',
            borderRadius: '10px',
            border: '1px solid #e2e8f0',
            background: '#ffffff',
            color: '#0f172a',
            textDecoration: 'none',
            fontSize: '14px',
          }}
        >
          返回首页
        </RemoteLink>
      </div>
    </>
  )
}
