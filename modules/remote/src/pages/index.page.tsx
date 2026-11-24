import RemoteWidget from '../RemoteWidget'

export default function RemoteHomePage() {
  return (
    <>
      <h1 style={{ margin: 0, fontSize: '28px' }}>远程应用</h1>
      <p style={{ margin: 0, color: '#475569', lineHeight: 1.7 }}>
        这是 remoteApp 的独立页面（端口 5001），路由规则与宿主一致，复用
        <code> shared/routePath.ts </code>
        自动生成。下面的组件同时通过 Module Federation 暴露给宿主。
      </p>
      <RemoteWidget />
    </>
  )
}
