import { Link, useParams } from 'react-router-dom'

export default function CompanyDetailPage() {
  const { id } = useParams()

  return (
    <div className="page container">
      <span className="badge">Company Detail</span>
      <h1 className="section__title">公司详情</h1>
      <p className="section__desc">
        当前文件：<code>src/pages/company/[id]/index.page.tsx</code>
        ，自动生成路由 <code>/company/:id</code>，当前 id：
        <code className="text-primary">{id}</code>
      </p>
      <div>
        <Link to="/company" className="btn btn--ghost">
          返回公司列表
        </Link>
      </div>
    </div>
  )
}
