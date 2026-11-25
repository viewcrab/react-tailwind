# 使用文档

本文档说明当前项目（Vite 8 + React 19 + TypeScript + Module Federation）在完成路由、KeepAlive、远程模块、测试与提交校验等改造后，日常如何开发、构建和排查问题。

---

## 1. 环境准备

| 项目 | 要求 |
| --- | --- |
| Node.js | `^20.19.0` 或 `>=22.12.0`（Vite 8 要求） |
| 推荐版本 | 24.12.0，见 `.nvmrc` |
| 浏览器（E2E） | 本机安装的 Chrome（`channel: 'chrome'`，无需 `playwright install`） |

```bash
nvm use 24.12.0
node -v
npm install
```

> 本机默认 Node 可能是 14.x，直接运行 Vite 8 会报错，务必先切换版本。

---

## 2. 启动开发环境

### 推荐：一条命令启动两个应用

```bash
npm run dev:all
```

| 应用 | 地址 | 说明 |
| --- | --- | --- |
| host（父应用） | http://localhost:5173 | 主应用，`/remote/*` 内嵌远程路由 |
| remoteApp | http://127.0.0.1:5001 | 远程应用，可独立访问 |

```bash
npm run dev:all      # host + remote
```

### 分开启动

```bash
npm run dev:remote   # 终端 1，remote 5001
npm run dev          # 终端 2，host 5173
```

### 自定义 remote 端口

端口优先级：**CLI 参数 > npm 参数 > `REMOTE_PORT` 环境变量 > 5001**。

```bash
npm run dev:remote -- --port 5004     # 推荐写法
npm run dev:remote --port=5004        # npm 会输出 deprecated 警告
REMOTE_PORT=5004 npm run dev:remote   # 环境变量
REMOTE_PORT=5004 npm run dev:all      # host 的远程入口会自动跟随
```

- `npm run dev:remote --port 5004`（空格写法）无效，npm 会把 `5004` 当成位置参数传给 Vite；
- 只启动远程且改了端口时，host 需要显式指定入口：

```bash
MF_REMOTE_ENTRY=http://127.0.0.1:5004/remoteEntry.js npm run dev
```

### 常用访问地址

| 地址 | 内容 |
| --- | --- |
| http://localhost:5173/ | 宿主首页 |
| http://localhost:5173/company | 公司示例 |
| http://localhost:5173/remote | 远程应用首页（内嵌） |
| http://localhost:5173/remote/about | 远程应用关于页（内嵌） |
| http://localhost:5173/remote/list/1 | 远程列表详情（内嵌） |
| http://127.0.0.1:5001/ | 远程应用独立运行 |

---

## 3. 路由使用

### 3.1 宿主路由

页面放在 `src/pages`，新建 `*.page.tsx` 即自动注册，无需改路由表。

| 文件路径（相对 `src/pages`） | 生成路由 |
| --- | --- |
| `index.page.tsx` | `/` |
| `about.page.tsx` | `/about` |
| `company/index.page.tsx` | `/company` |
| `company/[id]/index.page.tsx` | `/company/:id` |
| `new.list.[id].page.tsx` | `/new/list/:id` |
| `_.page.tsx` | `/*`（通配符） |
| `company/_.page.tsx` | `/company/*` |

规则：

- 文件名去掉 `.page.tsx` 后按 `.` 拆分；
- `[id]` → `:id`；
- `_` → `*`，通配符路由排在最后；
- 存在根级 `_.page.tsx` 时，内置 404 不再注册，由该页面兜底。

### 3.2 远程路由

页面放在 `modules/remote/src/pages`，规则与宿主完全一致（共用 `shared/routePath.ts`）：

```bash
modules/remote/src/pages/index.page.tsx       # /         （独立运行时）
modules/remote/src/pages/about.page.tsx       # /about
modules/remote/src/pages/list/[id].page.tsx   # /list/:id
```

新增远程页面后：

- **独立运行**：直接访问 http://127.0.0.1:5001/xxx；
- **嵌入宿主**：自动出现在 http://localhost:5173/remote/xxx，**无需修改宿主路由**。

宿主通过 `src/pages/remote/_.page.tsx`（`_` 通配规则生成 `remote/*`）挂载远程路由集合：

```tsx
const RemoteRoutes = lazy(() => import('remoteApp/RemoteRoutes'))

<RemoteRoutes basePath="/remote" />
```

### 3.3 远程页面的链接

远程页面里请使用 `RemoteLink` / `RemoteNavLink`，不要直接用 `Link`：

```tsx
import { RemoteLink } from '../remote-base'

<RemoteLink to="/about">关于</RemoteLink>
```

- 独立运行：生成 `/about`；
- 嵌入宿主：自动生成 `/remote/about`。

### 3.4 嵌套远程路由的 404

`modules/remote/src/RemoteRoutes.tsx` 会自动追加远程 404；若远程存在根级 `_.page.tsx`，则使用该页面兜底。

---

## 4. KeepAlive 使用

### 4.1 宿主

`src/layouts/RootLayout.tsx` 使用 `KeepAliveOutlet`，按 `pathname` 缓存页面，最多 10 个：

- 切换路由再返回，组件状态、DOM 保留；
- 新增页面无需额外配置。

### 4.2 远程独立运行

`modules/remote/src/layouts/RemoteLayout.tsx` 使用远程自己的 `KeepAliveOutlet`，行为与宿主一致。

### 4.3 嵌入宿主的远程路由

- 宿主 KeepAlive 负责缓存远程子路由页面；
- 宿主通过 `KeepAlivePathContext` 把缓存键传给 `src/pages/remote/_.page.tsx`；
- 远程 `RemoteRoutes` 使用 `useRoutes(routes, location)` 固定缓存页面的 location，避免隐藏页面跟随全局 location 重新匹配而被卸载。

因此以下操作都会保留状态：

- 远程页面内部 `RemoteLink` 往返（如 `/remote` ↔ `/remote/about`）；
- 宿主子导航往返（远程首页 / 远程关于 / 远程列表）；
- 浏览器后退 / 前进；
- 从 `/remote` 切到宿主其他页面再回来。

### 4.4 什么时候会重置

| 场景 | 是否保留 |
| --- | --- |
| 客户端路由切换（Link / NavLink / navigate） | 保留 |
| 浏览器后退/前进 | 保留 |
| 页面刷新、直接输入 URL、重新打开 | **重置**（内存态） |
| 开发时 HMR 触发整页 reload | **重置** |
| 超过 10 个不同页面 | 最早页面被淘汰 |

> 如果需要刷新后仍保留，请把关键状态持久化到 localStorage / sessionStorage，KeepAlive 不等于持久化。

---

## 5. Module Federation

### 5.1 角色

| 角色 | 配置 | 端口 | 暴露/消费 |
| --- | --- | --- | --- |
| host | `vite.config.ts` | 5173 | 消费 `remoteApp` |
| remote | `vite.remote.config.ts` | 5001 | 暴露 `RemoteWidget`、`RemoteRoutes` |

共享依赖：`react`、`react-dom`、`react-router-dom`（均 singleton），保证同一个 React / Router 上下文。

### 5.2 构建与部署

```bash
npm run build:remote    # 产物：modules/remote/dist-remote/（含 remoteEntry.js）
npm run build           # 宿主产物：dist/
```

部署时覆盖远程入口：

```bash
MF_REMOTE_ENTRY=https://cdn.example.com/modules/remote/remoteEntry.js npm run build
```

本地预览构建产物：

```bash
npm run preview:remote   # 5001
npm run preview          # 宿主（按需）
```

### 5.3 开发注意事项

- 远程与宿主使用独立的 Vite 预构建缓存（远程 `cacheDir` 已隔离），避免 MF 虚拟模块互相污染；
- 如出现 `Failed to resolve import "virtual:mf..."`，清理缓存后重启：

```bash
# 停掉 dev server
rm -rf node_modules/.vite modules/remote/node_modules/.vite
npm run dev:all
```

- 远程未启动时，宿主 `/remote` 会显示「远程应用未连接」，不会白屏；
- `@mf-types/`、`.mf/` 是 MF 生成物，已加入 `.gitignore`。

---

## 6. Ant Design Mobile

移动端组件库 **antd-mobile 5.43.0**，主题与站点 CSS 变量合并（PC 端 Ant Design 未引入）。

### 6.1 引入方式

组件从**具体子路径**引入，并引入主题入口处理 React 19 兼容：

```tsx
import Button from 'antd-mobile/es/components/button'
import Toast from 'antd-mobile/es/components/toast'

import '@/theme/antdMobile'

<Button
  color="primary"
  onClick={() => {
    Toast.show('操作成功')
  }}
>
  主要按钮
</Button>
```

- 不要使用 `import { Button } from 'antd-mobile'`：根入口会 `import './global'`，重复注入未分层的公用样式，破坏 base 层规则；
- [src/theme/antdMobile.ts](../src/theme/antdMobile.ts) 只负责调用 `unstableSetRender`，用 `createRoot` 适配 Toast / Modal 等命令式组件（React 19 已移除 `ReactDOM.render`）。

### 6.2 公用样式与分层

antd-mobile 的公用样式统一放入 `base` 层：

```css
/* shared/styles/global.css */
@import 'tailwindcss';
@import './tokens.css';
@import 'antd-mobile/es/global/global.css' layer(base);
@import './antd-mobile.css'; /* 内含 @layer base 的 --adm-* 映射 */
@import './base.css'; /* 同层、更晚加载，可覆盖组件库的 html/body 重置 */
@import './components.css';
@import './tailwind-theme.css';
```

顺序说明：

1. `antd-mobile` 默认变量与基础样式；
2. 项目 `--adm-*` 变量映射（同层后写，覆盖默认值）；
3. `base.css`（同层更晚，覆盖 body 字体/颜色/背景等）。

组件自身的样式（`button.css`、`card.css` 等）由具体组件按需引入，不参与分层。

### 6.3 主题映射

| antd-mobile 变量 | 站点变量 |
| --- | --- |
| `--adm-color-primary` | `--color-primary` |
| `--adm-color-success` / `warning` / `danger` | `--color-success` / `--color-warning` / `--color-danger` |
| `--adm-color-text` / `text-secondary` / `weak` / `light` | `--color-text` / `--color-text-secondary` / `--color-text-tertiary` |
| `--adm-color-background` | `--color-surface` |
| `--adm-color-background-body` | `--color-bg` |
| `--adm-color-box` / `fill-content` | `--color-surface-muted` |
| `--adm-color-border` | `--color-border` |
| `--adm-radius-s` / `m` / `l` | `--radius-sm` / `md` / `lg` |
| `--adm-font-family` | `--font-sans` |

- 浅色 / 深色自动跟随站点 `data-theme`，不需要 `ConfigProvider`；
- 变量映射与组件库默认值都在 `base` 层，映射文件后加载即可覆盖；
- 站点 `base.css` 同样在 base 层且更晚加载，因此组件库对 html/body 的重置不会影响其他页面；
- 修改主题只需改 `shared/styles/tokens.css`。

### 6.4 示例与测试

- 示例页：`src/pages/mobile/index.page.tsx`，访问 <http://localhost:5173/mobile>（顶部导航「移动端」）；
- E2E：`e2e/antd-mobile.spec.ts`（主色 / 卡片背景 / 深色切换 / Toast）。

> Toast、Modal 等命令式组件必须在引入 `@/theme/antdMobile` 后才能正常工作（React 19 适配）。

## 7. 测试

### 7.1 单元测试（Vitest + React Testing Library）

```bash
npm test              # 单次
npm run test:watch    # 监听
npm run test:coverage # 覆盖率
```

- 测试文件与源码同目录：`*.test.ts(x)`；
- 路由路径规则测试：`shared/routePath.test.ts`；
- `vitest` 配置在 `vite.config.ts` 的 `test` 字段。

### 7.2 E2E（Playwright）

```bash
npm run test:e2e      # 自动启动 remote(5001) + host(5175)
npm run test:e2e:ui   # UI 模式调试
```

- 使用本机 Chrome，无需下载浏览器；
- 默认 2 个 worker（并发过高时 Chrome 可能崩溃，CI 下为 1）；
- 临时排查可指定单文件/单用例：

```bash
npx playwright test e2e/federation.spec.ts --workers=1
npx playwright test -g "状态保留"
```

新增 E2E 用例放在 `e2e/*.spec.ts`。

---

## 8. 代码检查与提交

### 8.1 开发时实时检查

`npm run dev` 时，ESLint 结果会同时输出到：

- 终端（`stylish` 格式）；
- 浏览器控制台（F12，`console.error` / `console.warn`）。

修复后控制台提示「`[eslint] 未发现问题`」。

### 8.2 手动检查

```bash
npm run lint
```

页面文件名规则由 `eslint-plugins/local-filename-check.js` 校验，`_` 开头的通配页面是允许的。

### 8.3 提交校验

- husky + lint-staged：只检查本次暂存区的 `*.{ts,tsx}`；
- `eslint --max-warnings=0`，warning 也会阻止提交；
- Node < 20 时钩子会直接提示 `nvm use 24.12.0`；
- 紧急绕过（不推荐）：

```bash
git commit --no-verify -m "..."
```

---

## 9. 目录速查

```text
src/
├─ pages/                  # 宿主约定式路由（含 remote/_.page.tsx → /remote/*、mobile/index.page.tsx）
├─ components/KeepAliveOutlet.tsx
├─ layouts/RootLayout.tsx
├─ router/                 # autoRoutes / index / routePath（转导出 shared）
├─ store/                  # Redux Toolkit
├─ theme/
│  ├─ theme.ts             # 浅色/深色主题
│  └─ antdMobile.ts        # antd-mobile 样式入口 + React 19 兼容
└─ types/federation.d.ts   # 远程模块类型声明

shared/
├─ routePath.ts            # 宿主与远程共用的路径生成规则
└─ styles/                 # 主题与全局样式（含 antd-mobile.css 变量映射）

modules/remote/src/
├─ RemoteWidget.tsx        # 暴露给宿主的组件
├─ RemoteRoutes.tsx        # 暴露给宿主的远程路由
├─ remote-base.tsx         # basePath 上下文与 RemoteLink/RemoteNavLink
├─ components/KeepAliveOutlet.tsx
├─ layouts/RemoteLayout.tsx
├─ pages/                  # 远程约定式路由页面
└─ router/                 # 远程自动路由

vite.config.ts             # 宿主配置（MF host）
vite.remote.config.ts      # 远程配置（MF remote、端口解析）
playwright.config.ts       # E2E 配置
```

---

## 10. 常见问题

| 现象 | 处理 |
| --- | --- |
| `SyntaxError` / Vite 无法启动 | 确认 `nvm use 24.12.0`（Vite 8 需要 Node 20+） |
| 端口被占用 | 默认 strictPort；释放端口或通过 `--port` / `REMOTE_PORT` 换端口 |
| `/remote` 显示「远程应用未连接」 | 先启动 `npm run dev:remote` |
| MF 虚拟模块解析失败、页面空白 | 清理 `node_modules/.vite` 与 `modules/remote/node_modules/.vite` 后重启 |
| 远程页面切换后状态重置 | 确认没有整页刷新/HMR reload；详见第 4 节 |
| 新增页面访问 404 | 确认文件在正确目录、以 `.page.tsx` 结尾；必要时重启 dev server |
| E2E worker 崩溃 | 使用 `--workers=1`，或确认没有残留 dev server / Chrome |
| 构建出现 `PLUGIN_TIMINGS`/dts 提示 | 信息性日志，不影响产物 |
| 改了远程端口但宿主仍请求 5001 | 设置 `MF_REMOTE_ENTRY` 或 `REMOTE_PORT=新端口 npm run dev:all` |
