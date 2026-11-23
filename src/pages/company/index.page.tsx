import { Link } from 'react-router-dom'

export default function CompanyPage() {
  return (
    <div className="page container">
      <span className="badge">Company</span>
      <h1 className="section__title">公司列表</h1>
      <p className="section__desc">
        当前文件：<code>src/pages/company/index.page.tsx</code>
        ，自动生成路由 <code>/company</code>。
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/company/42" className="btn btn--primary">
          查看公司 42
        </Link>
        <Link to="/new/list/9" className="btn btn--ghost">
          查看新闻 9
        </Link>
      </div>
    </div>
  )
}
