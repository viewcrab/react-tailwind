import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

import { isDynamicSegment, toPathSegments } from '../../shared/routePath'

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
 * 路径生成规则见 ../../shared/routePath.ts。
 */

interface PageModule {
  default: ComponentType
}

const pages = import.meta.glob<PageModule>('/src/pages/**/*.page.tsx')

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
