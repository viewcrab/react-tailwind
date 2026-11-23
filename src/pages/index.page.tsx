import { Link } from 'react-router-dom'
import { useReducer, useState, useEffect, useLayoutEffect, useRef } from 'react'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { clearUser, defaultUser, setUser } from '@/store/slices/userSlice'
interface Feature {
  tag: string
  title: string
  desc: string
}


type Action = { type: string; index: number }


const features:Feature[] = [
  {
    tag: 'Router',
    title: 'React Router 7',
    desc: '基于 createBrowserRouter 的布局路由，内置 404 页面，新增页面只需在 src/router/index.tsx 注册。',
  },
  {
    tag: 'TS',
    title: 'TypeScript 严格模式',
    desc: '开启 strict 与常用严格检查，支持 @/* 路径别名，开发体验开箱即用。',
  },
  {
    tag: 'Lint',
    title: 'ESLint 9 Flat Config',
    desc: 'typescript-eslint 推荐规则 + React Hooks + React Refresh，npm run lint 一键检查。',
  },
  {
    tag: 'Theme',
    title: 'CSS 变量主题',
    desc: '颜色、间距、圆角、阴影等设计令牌集中在 tokens.css，深浅色主题一键切换。',
  },
]

const swatches = [
  { name: '主色 Primary', varName: '--color-primary', value: 'var(--color-primary)' },
  { name: '页面背景 Background', varName: '--color-bg', value: 'var(--color-bg)' },
  { name: '卡片表面 Surface', varName: '--color-surface', value: 'var(--color-surface)' },
  { name: '正文文字 Text', varName: '--color-text', value: 'var(--color-text)' },
  { name: '次要文字 Muted', varName: '--color-text-secondary', value: 'var(--color-text-secondary)' },
  { name: '边框 Border', varName: '--color-border', value: 'var(--color-border)' },
  { name: '成功 Success', varName: '--color-success', value: 'var(--color-success)' },
  { name: '警告 Warning', varName: '--color-warning', value: 'var(--color-warning)' },
  { name: '危险 Danger', varName: '--color-danger', value: 'var(--color-danger)' },
]

function reducer(state: Feature[], action: Action) {
  switch (action.type) {
    case 'TOGGLE_THEME': {
      const next = [...state];
      next[action.index] = {
        ...next[action.index],
        tag: next[action.index].tag + ' Theme',
      }
      return next;
    }
    default:
      return state
  }
}
export default function HomePage() {

  const [state, dispatch] = useReducer(reducer, features);
  const [list, setList] = useState(swatches);
  const user = useAppSelector((storeState) => storeState.user.info);
  const appDispatch = useAppDispatch();
  const root = useRef<HTMLDivElement>(null);
  const refs = useRef<HTMLDivElement[]>([]);

  /**
   *
   * 依赖写法	执行时机	典型用途
      依赖写法	执行时机	典型用途
      useEffect(fn)	每次渲染后都执行	不推荐，几乎用不到
      useEffect(fn, [a, b])	a 或 b 变化时执行	响应某个状态/属性变化
      useEffect(fn, [])	仅挂载时执行一次	初始化请求、订阅、定时器
   */

  useEffect(() => {  // useEffect 适合处理 网络请求、事件监听、定时器、DOM 操作、第三方库初始化、订阅/连接外部系统。
    // count 真正更新后才会执行
    console.log('更新后的 count:', state);
    return () => {
      // count 销毁前执行, state 有变更时也会执行
      console.log('销毁前的 count:', state);
    }
  }, [state]);


  // 路由激活后执行
  useEffect(() => {
    console.log('路由激活HOME');
    return () => {
      console.log('路由销毁HOME');
    }
  }, []);

  useLayoutEffect(() => {
    // 读取 DOM / 修改样式 / 同步更新状态  只用于dom相关的操作  dom更新绘制之前
    console.log(root.current)
    console.log(refs.current)
    return () => {
      // 可选：清理
    };
  }, [list]);
  // render → useInsertionEffect → DOM 变更 → useLayoutEffect → 浏览器绘制 → useEffect

  // useInsertionEffect 是 React 18 新增的 Hook，专门用于在 DOM 变更前同步插入样式，官方明确说："除非你在写 CSS-in-JS 库，否则应该用 useEffect 或 useLayoutEffect"

  return (
    <div className="page container" ref={root}>
      <section className="hero">
        <span className="badge">Vite 7 · React 19 · TypeScript</span>
        <h1>从一个干净、可用的起点开始</h1>
        <p className="hero__desc">
          路由、TypeScript、ESLint 与一套基于 CSS 变量的主题系统已经配置完成，
          直接开始写业务即可。
        </p>
        <div className="hero__actions">
          <Link to="/about" className="btn btn--primary">
            了解主题变量
          </Link>
          <a
            className="btn btn--ghost"
            href="https://vite.dev/guide/"
            target="_blank"
            rel="noreferrer"
          >
            Vite 文档
          </a>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">已内置的能力</h2>
        <div className="feature-grid">
          {state.map((feature, index) => (
            <article className="card" key={feature.title} onClick={() => dispatch({ type: 'TOGGLE_THEME', index })}>
              <span className="badge">{feature.tag}</span>
              <h3>{feature.title}</h3>
              <p className="feature-card__desc">{feature.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">主题色板</h2>
        <p className="section__desc">
          所有颜色都来自 <code>src/styles/tokens.css</code>
          ，切换深色主题时会自动替换为对应的深色值。
        </p>
        <div className="swatch-grid">
          {list.map((swatch, i) => (
            <div className="swatch"
              ref={(el) => {
                if (el) {
                  refs.current[i] = el;
                } else {
                  delete refs.current[i];
                }
              }}
            key={swatch.varName} onClick={() => setList([...list.reverse()])}>
              <div
                className="swatch__color"
                style={{ background: swatch.value }}
              />
              <div className="swatch__meta">
                <span className="swatch__name">{swatch.name}</span>
                <span className="swatch__var">{swatch.varName}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Redux Toolkit · 用户信息</h2>
        <p className="section__desc">
          用户信息存放在 Redux store 的 <code>user</code> slice 中，通过
          <code> useAppSelector </code>读取、<code>useAppDispatch</code> 更新。
        </p>
        <div className="card">
          {user ? (
            <dl className="info-list">
              <div className="info-list__row">
                <dt>名称</dt>
                <dd>{user.name}</dd>
              </div>
              <div className="info-list__row">
                <dt>用户 ID</dt>
                <dd>{user.userId}</dd>
              </div>
              <div className="info-list__row">
                <dt>手机号</dt>
                <dd>{user.mobile}</dd>
              </div>
            </dl>
          ) : (
            <p className="feature-card__desc">当前没有用户信息。</p>
          )}
          <div className="card__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => appDispatch(setUser(defaultUser))}
            >
              写入用户
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => appDispatch(clearUser())}
            >
              清空用户
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
