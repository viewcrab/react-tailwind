import { Link, useParams } from 'react-router-dom'

export default function NewsDetailPage() {
  const { id } = useParams()

  return (
    <div className="page container">
      <span className="badge">News</span>
      <h1 className="section__title">新闻详情</h1>
      <p className="section__desc">
        当前文件：<code>src/pages/new/list/[id].page.tsx</code>
        ，文件名按 <code>.</code> 拆分，自动生成路由
        <code> /new/list/:id</code>，当前 id：
        <code className="text-primary">{id}</code>
      </p>
      <div>
        <Link to="/company" className="btn btn--ghost">
          返回演示页
        </Link>
      </div>
    </div>
  )
}
