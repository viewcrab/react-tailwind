import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="container">
      <div className="not-found">
        <div className="not-found__code" aria-hidden="true">
          404
        </div>
        <h1>页面不存在</h1>
        <p className="section__desc">你访问的地址没有对应的路由。</p>
        <Link to="/" className="btn btn--primary">
          返回首页
        </Link>
      </div>
    </div>
  )
}
