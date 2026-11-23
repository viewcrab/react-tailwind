# React + Vite + TypeScript Starter

基于 Vite 7 + React 19 + TypeScript 的前端项目模板，已配置路由、Redux Toolkit 状态管理、Tailwind CSS、ESLint 和一套基于 CSS 变量的主题系统。

## 环境要求

- Node.js **>= 20.19**（推荐 24.x）
- npm

> 本项目默认使用 Node 24.12.0，已提供 `.nvmrc`。
> 如果你的默认 Node 版本较旧（例如 14.x），请先切换：
>
> ```bash
> nvm use 24.12.0   # 使用 .nvmrc 中指定的版本
> node -v
> ```

## 快速开始

```bash
npm install
npm run dev      # 启动开发服务器，默认 http://localhost:5173
```

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务器（HMR） |
| `npm run build` | 类型检查 + 生产构建，输出到 `dist/` |
| `npm run preview` | 本地预览生产构建产物 |
| `npm run lint` | ESLint 检查全部源码 |
| `npm test` | 运行单元测试（Vitest，单次） |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run test:coverage` | 运行测试并输出覆盖率报告 |
| `npm run test:e2e` | 运行 Playwright E2E 测试（自动启动 dev server） |
| `npm run test:e2e:ui` | 以 Playwright UI 模式运行 E2E 测试 |

## 目录结构

```
├─ public/                  # 静态资源（favicon 等）
├─ src/
│  ├─ components/
│  │  ├─ KeepAliveOutlet.tsx # 路由级 KeepAlive（基于 React Activity）
│  │  ├─ NotFoundPage.tsx   # 404
│  │  └─ RouteFallback.tsx  # 懒加载路由的加载占位
│  ├─ layouts/
│  │  └─ RootLayout.tsx     # 全局布局：顶部导航 + 主题切换 + Footer
│  ├─ pages/                # 约定式路由目录，自动注册
│  │  ├─ index.page.tsx     # /
│  │  ├─ about/index.page.tsx        # /about
│  │  ├─ company/
│  │  │  ├─ index.page.tsx           # /company
│  │  │  └─ [id]/index.page.tsx      # /company/:id
│  │  └─ new/list/[id].page.tsx      # /new/list/:id
│  ├─ router/
│  │  ├─ autoRoutes.ts      # 扫描 pages 自动生成路由
│  │  ├─ routePath.ts       # 路径生成规则（纯函数，已单测）
│  │  └─ index.tsx          # 路由表（布局 + 404）
│  ├─ store/
│  │  ├─ index.ts           # configureStore 与 RootState / AppDispatch 类型
│  │  ├─ hooks.ts           # useAppDispatch / useAppSelector
│  │  └─ slices/
│  │     └─ userSlice.ts    # 用户信息 slice
│  ├─ styles/
│  │  ├─ tokens.css         # ★ 设计令牌：所有公用 CSS 变量
│  │  ├─ tailwind-theme.css # 令牌 → Tailwind 工具类映射（@theme inline）
│  │  ├─ base.css           # 基础重置与全局元素样式（@layer base）
│  │  ├─ components.css     # 布局与通用组件样式（@layer components）
│  │  └─ global.css         # 汇总入口，main.tsx 中引入
│  ├─ theme/
│  │  └─ theme.ts           # 深浅色主题切换（localStorage 持久化）
│  ├─ test/
│  │  └─ setup.ts           # 测试环境初始化（jest-dom、matchMedia 桩）
│  ├─ main.tsx              # 应用入口
│  └─ vite-env.d.ts
├─ e2e/                     # Playwright E2E 用例
├─ index.html               # 含首屏主题防闪脚本
├─ eslint.config.js         # ESLint 9 Flat Config
├─ playwright.config.ts     # E2E 配置（复用本机 Chrome）
├─ vite-plugins/
│  └─ eslintConsole.ts      # 开发时 ESLint 结果输出到终端 + 浏览器控制台
├─ vite.config.ts           # Vite 配置（@ → src 别名）
└─ tsconfig*.json           # TypeScript 项目引用配置
```

## 路由（约定式自动生成）

[`src/router/autoRoutes.ts`](src/router/autoRoutes.ts) 使用 `import.meta.glob` 扫描 `src/pages` 下所有 `*.page.tsx` 自动生成路由，新增页面只需新建文件，无需手动注册。

[`src/router/index.tsx`](src/router/index.tsx) 只负责挂载全局布局和 404：

```tsx
export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    HydrateFallback: RouteFallback,
    children: [
      ...autoRoutes,
      {
        path: '*',
        lazy: () =>
          import('@/components/NotFoundPage').then((m) => ({
            Component: m.default,
          })),
      },
    ],
  },
])
```

### 命名规则

| 文件路径（相对 `src/pages`） | 生成路由 |
| --- | --- |
| `index.page.tsx` | `/` |
| `about.page.tsx` | `/about` |
| `company/index.page.tsx` | `/company` |
| `company/[id]/index.page.tsx` | `/company/:id` |
| `new.list.[id].page.tsx` | `/new/list/:id` |
| `index.[id].page.tsx` | `/:id` |

- 文件名去掉 `.page.tsx` 后按 `.` 拆分为路径片段，文件夹路径在前、文件名片段在后；
- 文件夹名 / 文件名片段中形如 `[id]` 的会转为动态参数 `:id`（兼容 `[:id]` 写法），组件里用 `useParams()` 获取；
- 片段 `index` 会被忽略，表示“当前文件夹的首页”；
- 文件按相对于 `src/pages` 的路径定位，因此可以任意嵌套文件夹。

### 加载与 404

- 每个页面通过路由的 `lazy` 按需加载，Vite 会自动拆出独立 chunk；
- `RootLayout` 保持同步加载，路由切换时布局不闪动；
- 首次进入站点由 `HydrateFallback`（[src/components/RouteFallback.tsx](src/components/RouteFallback.tsx)）显示占位；
- 未匹配到的地址由 `*` 路由显示 [NotFoundPage](src/components/NotFoundPage.tsx)；
- 新增 / 删除 `*.page.tsx` 时 Vite 会自动重新生成路由。

> 注意：若创建 `src/pages/[id].page.tsx`，它会匹配所有一级地址（如 `/foo`）。静态路由（`/about`、`/company`）仍会优先匹配，但其他一级地址将显示该动态页而不是 404，请按需使用。

## 路由缓存（KeepAlive）

离开页面时不再卸载，而是隐藏并保留组件状态，返回时原样恢复。基于 React 19.2+ 内置的 `<Activity>`，无需第三方库，且兼容 `StrictMode`。

实现见 [src/components/KeepAliveOutlet.tsx](src/components/KeepAliveOutlet.tsx)，在 [RootLayout](src/layouts/RootLayout.tsx) 中用 `<KeepAliveOutlet />` 替代 `<Outlet />`：

```tsx
import KeepAliveOutlet from '@/components/KeepAliveOutlet'

<main className="site-main">
  <KeepAliveOutlet />
</main>
```

- 以 `pathname` 为缓存键，`/company/42` 与 `/company/43` 分别缓存；
- 默认最多缓存 10 个页面，按首次访问顺序淘汰最早的；
- 隐藏期间 DOM 保留、副作用（`useEffect` 等）暂停，重新显示时副作用重新执行；
- 已验证：在首页修改状态后切换到其他路由再返回，状态保持不变。

> 如果某个页面希望每次进入都重新挂载（例如登录页），可以在 `KeepAliveOutlet` 中为这类路径跳过缓存或使用独立 key。

## 主题与 CSS 变量

所有公用变量集中在 [`src/styles/tokens.css`](src/styles/tokens.css)，分两层：

1. **原始值**：品牌色阶（`--color-brand-50` ~ `--color-brand-800`）、间距、圆角、阴影、字体等；
2. **语义色**：`--color-bg`、`--color-surface`、`--color-text`、`--color-border`、`--color-primary` 等。

业务样式统一引用语义变量：

```css
.card {
  color: var(--color-text);
  background: var(--color-surface);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-sm);
}
```

### 换品牌色

只改 `tokens.css` 中的品牌色阶，语义色自动跟随：

```css
:root {
  --color-brand-600: #2563eb; /* 换成你们的主色 */
}
```

### 深色主题

深色主题只覆盖语义色，`[data-theme='dark']` 在 `tokens.css` 末尾。运行时由 `src/theme/theme.ts` 在 `<html>` 上设置 `data-theme`，并通过 `localStorage` 记住用户选择；未设置过时跟随系统 `prefers-color-scheme`。

```tsx
import { useTheme } from '@/theme/theme'

const { theme, toggleTheme } = useTheme()
```

### 常用变量速查

| 分组 | 变量 |
| --- | --- |
| 颜色 | `--color-bg` `--color-surface` `--color-text` `--color-text-secondary` `--color-border` `--color-primary` `--color-success` `--color-warning` `--color-danger` |
| 间距 | `--space-1` ~ `--space-20`（4px 基准） |
| 圆角 | `--radius-sm` `--radius-md` `--radius-lg` `--radius-xl` `--radius-full` |
| 阴影 | `--shadow-sm` `--shadow-md` `--shadow-lg` |
| 字体 | `--font-sans` `--font-mono` `--text-xs` ~ `--text-4xl` `--leading-*` `--weight-*` |
| 布局 / 动效 | `--container-max` `--header-height` `--duration-*` `--ease-standard` |

## 状态管理（Redux Toolkit）

Store 在 [`src/store/index.ts`](src/store/index.ts) 创建，并通过 `main.tsx` 中的 `<Provider>` 注入。目前包含一个 `user` slice，用于存放用户信息：

```ts
export interface UserInfo {
  name: string
  userId: string
  mobile: number
}

export const defaultUser: UserInfo = {
  name: '名称',
  userId: 'emafj24554521',
  mobile: 13265155297,
}
```

提供的 actions：

| action | 说明 |
| --- | --- |
| `setUser(user)` | 整体写入用户信息（登录后使用） |
| `updateUser(partial)` | 局部更新，例如修改昵称 |
| `clearUser()` | 清空用户信息（退出登录） |

组件中使用带类型的 hooks：

```tsx
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { clearUser, setUser } from '@/store/slices/userSlice'

const user = useAppSelector((state) => state.user.info)
const dispatch = useAppDispatch()

dispatch(setUser({ name: '张三', userId: '123', mobile: 13800000000 }))
dispatch(clearUser())
```

新增业务模块时，在 `src/store/slices/` 下创建 slice，并注册到 `configureStore` 的 `reducer` 中即可。

## Tailwind CSS

使用 Tailwind CSS v4（`@tailwindcss/vite` 插件，无需 `tailwind.config.js`）。

- 入口：[src/styles/global.css](src/styles/global.css) 中 `@import 'tailwindcss'`
- 令牌映射：[src/styles/tailwind-theme.css](src/styles/tailwind-theme.css) 通过 `@theme inline` 把 `tokens.css` 的变量映射为工具类
- 自定义组件样式分别放在 `@layer base` 与 `@layer components`，Tailwind utilities 可以正常覆盖

```tsx
<div className="flex flex-wrap gap-3">
  <span className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-on-primary">
    bg-primary
  </span>
  <span className="rounded-full border border-border bg-surface text-text">
    border-border
  </span>
</div>
```

可用的语义色工具类：`bg-bg`、`bg-surface`、`bg-primary`、`bg-success`、`bg-warning`、`bg-danger` 及对应的 `text-*`、`border-*`、`*-soft` 变体。因为工具类直接引用 CSS 变量，深浅主题切换会自动生效。

如需写 `dark:` 变体，项目已将其绑定到 `data-theme`：

```css
@custom-variant dark (&:where([data-theme='dark'], [data-theme='dark'] *));
```

```tsx
<div className="bg-surface dark:bg-surface-muted">...</div>
```

## 路径别名

`@` 指向 `src`，已在 `vite.config.ts` 与 `tsconfig.app.json` 中同步配置：

```ts
import { router } from '@/router'
```

## ESLint

ESLint 9 Flat Config，集成 `typescript-eslint`、`eslint-plugin-react-hooks` 与 `eslint-plugin-react-refresh`。执行：

```bash
npm run lint
```

### 开发时实时检查（终端 + 浏览器控制台）

[`vite-plugins/eslintConsole.ts`](vite-plugins/eslintConsole.ts) 是一个轻量的 Vite 插件，`npm run dev` 时：

- 启动后检查 `src/**/*.{ts,tsx}`；
- 新增 / 修改 / 删除文件时增量检查，修改 `eslint.config.js` 后重新全量检查；
- 结果同时输出到：
  - **终端**：ESLint `stylish` 格式，有错误时红色输出；
  - **浏览器控制台**（F12）：逐条 `console.error` / `console.warn`，并汇总条数；
- 问题全部修复后，浏览器控制台会提示“`[eslint] 未发现问题`”。

该插件只在 `vite dev` 生效，不影响 `npm run build` 和单元测试（Vitest 环境下自动跳过）；它只负责提示，不会中断开发服务器。提交时的强制校验仍由 husky + lint-staged 负责。

## Git 提交校验

使用 **husky + lint-staged**，提交前自动检查暂存区的改动，lint 不通过会直接中止提交。

| 文件 | 作用 |
| --- | --- |
| [.husky/pre-commit](.husky/pre-commit) | 提交钩子：Node 版本检查 + `npx lint-staged` |
| [package.json](package.json) | `lint-staged` 规则：`*.{ts,tsx}` 执行 `eslint --max-warnings=0`；`prepare: husky` 在安装依赖时初始化钩子 |

行为说明：

- 只检查本次提交涉及的文件，速度快，不会因历史代码报错而无法提交；
- `--max-warnings=0` 表示 warning 也会阻止提交；
- 当前 Node < 20 时直接提示 `nvm use 24.12.0`，避免 ESLint 以难懂的方式失败；
- `.husky/_` 为 husky 自动生成的运行时文件，已加入 `.gitignore`。

确实需要跳过时（不推荐）：

```bash
git commit --no-verify -m "..."
```

## 单元测试

使用 **Vitest + React Testing Library + jsdom**：

- 配置位于 [vite.config.ts](vite.config.ts) 的 `test` 字段（复用 Vite 的别名与插件）；
- 初始化文件 [src/test/setup.ts](src/test/setup.ts)：自动清理 DOM、注册 `jest-dom` 断言、提供 `matchMedia` 桩；
- 测试文件与源码同目录，命名为 `*.test.ts` / `*.test.tsx`，由 `tsc -b` 一并做类型检查。

```bash
npm test              # 单次运行
npm run test:watch    # 监听模式
npm run test:coverage # 覆盖率报告（输出到 coverage/）
```

当前覆盖：

| 测试文件 | 覆盖内容 |
| --- | --- |
| [routePath.test.ts](src/router/routePath.test.ts) | 约定式路由的路径生成（`index`、`[id]`、点分文件名等） |
| [autoRoutes.test.ts](src/router/autoRoutes.test.ts) | `import.meta.glob` 扫描结果与静态/动态路由排序 |
| [userSlice.test.ts](src/store/slices/userSlice.test.ts) | 用户信息初始值、`setUser` / `updateUser` / `clearUser` |
| [KeepAliveOutlet.test.tsx](src/components/KeepAliveOutlet.test.tsx) | 路由切换后页面组件状态保留 |
| [theme.test.ts](src/theme/theme.test.ts) | 主题应用、localStorage 持久化、切换、跟随系统偏好 |

写测试时显式从 `vitest` 导入 `describe / it / expect / vi`，组件测试使用 `@testing-library/react` 与 `@testing-library/user-event`。

## E2E 测试

使用 **Playwright**，配置见 [playwright.config.ts](playwright.config.ts)：

- 直接使用本机安装的 Chrome（`channel: 'chrome'`），无需执行 `playwright install` 下载浏览器；
- 运行前自动在 `5175` 端口启动 dev server，结束后自动关闭；
- 默认并行执行，CI 下开启重试；失败时保留截图与 trace。

```bash
npm run test:e2e      # 命令行运行
npm run test:e2e:ui   # 打开 Playwright UI 调试
```

当前覆盖：

| 测试文件 | 覆盖内容 |
| --- | --- |
| [e2e/navigation.spec.ts](e2e/navigation.spec.ts) | 首页 / 关于页 / 公司页导航、动态路由 `/company/42` 与 `/new/list/9`、404 页面 |
| [e2e/theme.spec.ts](e2e/theme.spec.ts) | 深浅色主题切换，以及刷新后从 localStorage 恢复 |
| [e2e/keep-alive.spec.ts](e2e/keep-alive.spec.ts) | 切换路由后首页组件状态保持（KeepAlive） |

> E2E 依赖 Node 20+，运行前先 `nvm use 24.12.0`。若机器没有安装 Chrome，可执行 `npx playwright install chromium` 并去掉配置中的 `channel`。





已完成分析，参考了13篇资料
React 内置 Hook 可以按用途分成几类，常用的是 useState、useEffect、useContext、useRef、useMemo、useCallback、useReducer。267
状态类
useState：声明组件状态，最常用。26
useReducer：适合复杂状态更新逻辑，类似小型 Redux。26
副作用类
useEffect：处理数据请求、订阅、定时器等副作用。28
useLayoutEffect：在浏览器绘制前同步执行，适合读取/修改布局。210
useInsertionEffect：在 DOM 变更前执行，主要用于 CSS-in-JS 库。210
Context / Ref 类
useContext：读取 Context，避免 props 层层传递。26
useRef：保存 DOM 引用或可变值，更新不会触发重渲染。26
useImperativeHandle：配合 forwardRef 自定义暴露给父组件的 ref。28
性能优化类
useMemo：缓存计算结果。26
useCallback：缓存函数引用，配合 React.memo 减少子组件重渲染。26
并发与外部状态类
useTransition：把状态更新标记为非紧急，提升交互响应。15
useDeferredValue：延迟更新非关键 UI。15
useId：生成稳定的唯一 ID，常用于表单、无障碍属性。15
useSyncExternalStore：安全订阅外部数据源，如 Redux、Zustand 等。15
其他 / 较新 Hook
useDebugValue：在 DevTools 中显示自定义 Hook 的标签。310
useActionState：React 19+ 新增，用于管理表单/动作状态。1011
useOptimistic：React 19+ 新增，用于乐观更新。11
use：React 19+ 新增，可读取 Promise 或 Context。511
useEffectEvent：较新 API，用于从 Effect 中分离事件逻辑。