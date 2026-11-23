import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

/**
 * 约定式自动路由
 *
 * 扫描 src/pages 下所有 *.page.tsx，按文件 / 文件夹名生成路由：
 *
 *   pages/index.page.tsx                    -> /
 *   pages/about.page.tsx                    -> /about
 *   pages/company/index.page.tsx            -> /company
 *   pages/company/[id]/index.page.tsx       -> /company/:id
 *   pages/new.list.[id].page.tsx            -> /new/list/:id
 *   pages/index.[id].page.tsx               -> /:id
 *
 * 规则：
 *   1. 文件名去掉 `.page.tsx` 后按 `.` 拆分为路径片段；
 *   2. 文件夹名、文件名中形如 `[id]` 的片段转为动态参数 `:id`（兼容 `[:id]` 写法）；
 *   3. 片段名 `index` 会被忽略，常用于表示“当前文件夹的首页”；
 *   4. 文件夹路径在前，文件名片段在后。
 */

interface PageModule {
  default: ComponentType
}

const pages = import.meta.glob<PageModule>('/src/pages/**/*.page.tsx')

const DYNAMIC_SEGMENT = /^\[(.+)\]$/

/** [id] -> :id；[:id] 也会被规范化为 :id */
function toRouteSegment(segment: string): string {
  const match = segment.match(DYNAMIC_SEGMENT)
  if (!match) {
    return segment
  }
  return `:${match[1].replace(/^:/, '')}`
}

/** /src/pages/company/[id]/index.page.tsx -> ['company', ':id'] */
function toPathSegments(filePath: string): string[] {
  const relativePath = filePath.replace(/^\/src\/pages\//, '')
  const parts = relativePath.split('/')
  const fileName = parts.pop() ?? ''

  const folderSegments = parts.map(toRouteSegment)

  const fileSegments = fileName
    .replace(/\.page\.tsx$/, '')
    .split('.')
    .filter((token) => token !== '' && token !== 'index')
    .map(toRouteSegment)

  return [...folderSegments, ...fileSegments]
}

function isDynamicSegment(segment: string): boolean {
  return segment.startsWith(':')
}

const entries = Object.entries(pages).map(([filePath, loader]) => ({
  segments: toPathSegments(filePath),
  loader,
}))

// 静态路由优先于动态路由，同级按字母排序；最终匹配仍由 React Router 的排名算法决定
entries.sort((a, b) => {
  if (a.segments.length === 0) return -1
  if (b.segments.length === 0) return 1

  const aDynamic = a.segments.some(isDynamicSegment)
  const bDynamic = b.segments.some(isDynamicSegment)
  if (aDynamic !== bDynamic) {
    return aDynamic ? 1 : -1
  }

  return a.segments.join('/').localeCompare(b.segments.join('/'))
})

export const autoRoutes: RouteObject[] = entries.map(({ segments, loader }) => {
  const lazy = () => loader().then((mod) => ({ Component: mod.default }))

  return segments.length === 0
    ? { index: true, lazy }
    : { path: segments.join('/'), lazy }
})
