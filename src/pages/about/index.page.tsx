const usage = `/* 1. 在任意组件样式里直接引用令牌 */
.card {
  color: var(--color-text);
  background: var(--color-surface);
  padding: var(--space-6);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}

/* 2. 品牌色只改一处，语义色自动跟随 */
:root {
  --color-brand-600: #2563eb; /* 换成你们的主色 */
}

/* 3. 深色主题只需覆盖语义色 */
[data-theme='dark'] {
  --color-bg: #0b1120;
  --color-surface: #111a2e;
  --color-text: #e2e8f0;
}`

const tokenGroups = [
  { name: '颜色', desc: '品牌色阶 + 语义色（bg / surface / text / border / primary / success / warning / danger）' },
  { name: '间距', desc: '--space-1 ~ --space-20，4px 基准' },
  { name: '圆角', desc: '--radius-sm / md / lg / xl / full' },
  { name: '阴影', desc: '--shadow-sm / md / lg，深色主题下自动加深' },
  { name: '字体', desc: '字体族、字号、行高、字重' },
  { name: '布局 / 动效', desc: '容器宽度、头部高度、过渡时长与缓动曲线' },
]

export default function AboutPage() {
  return (
    <div className="page container">
      <section className="section">
        <span className="badge">Theme</span>
        <h1 className="section__title">主题变量是怎么组织的</h1>
        <p className="section__desc">
          设计令牌分两层：第一层是品牌色阶等原始值，第二层是语义色。
          业务代码只使用语义色，换肤时不需要改动任何组件。
        </p>
      </section>

      <section className="section">
        <h2 className="section__title">令牌分组</h2>
        <div className="feature-grid">
          {tokenGroups.map((group) => (
            <article className="card" key={group.name}>
              <h3>{group.name}</h3>
              <p className="feature-card__desc">{group.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">使用示例</h2>
        <pre className="code-block">
          <code>{usage}</code>
        </pre>
        <dl className="info-list">
          <div className="info-list__row">
            <dt>令牌定义</dt>
            <dd>src/styles/tokens.css</dd>
          </div>
          <div className="info-list__row">
            <dt>基础重置</dt>
            <dd>src/styles/base.css</dd>
          </div>
          <div className="info-list__row">
            <dt>组件样式</dt>
            <dd>src/styles/components.css</dd>
          </div>
          <div className="info-list__row">
            <dt>主题切换逻辑</dt>
            <dd>src/theme/theme.ts</dd>
          </div>
        </dl>
      </section>

      <section className="section">
        <span className="badge">Tailwind</span>
        <h2 className="section__title">Tailwind CSS v4</h2>
        <p className="section__desc">
          主题令牌已映射为工具类，下面这些标签完全使用 Tailwind 编写，切换深色主题时会自动跟随：
        </p>
        <div className="flex flex-wrap gap-3">
          <span className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary">
            bg-primary
          </span>
          <span className="rounded-full border border-border bg-surface px-4 py-2 text-sm text-text">
            border-border
          </span>
          <span className="rounded-full bg-success-soft px-4 py-2 text-sm text-success">
            bg-success-soft
          </span>
          <span className="rounded-full bg-warning-soft px-4 py-2 text-sm text-warning">
            bg-warning-soft
          </span>
          <span className="rounded-full bg-danger-soft px-4 py-2 text-sm text-danger">
            bg-danger-soft
          </span>
        </div>
      </section>
    </div>
  )
}
