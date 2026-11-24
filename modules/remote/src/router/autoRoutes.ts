import { lazy, type ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

import {
  isDynamicSegment,
  isWildcardSegment,
  toPathSegments,
} from '@root/shared/routePath';

/**
 * 远程应用的约定式自动路由，规则与宿主完全一致（复用 shared/routePath.ts）：
 *
 *   src/pages/index.page.tsx              -> /
 *   src/pages/about.page.tsx              -> /about
 *   src/pages/list/index.page.tsx         -> /list
 *   src/pages/list/[id].page.tsx          -> /list/:id
 *   src/pages/new.list.[id].page.tsx      -> /new/list/:id
 */

interface PageModule {
  default: ComponentType
}

const pages = import.meta.glob<PageModule>('/src/pages/**/*.page.tsx')

const entries = Object.entries(pages).map(([filePath, loader]) => ({
  segments: toPathSegments(filePath),
  loader,
}))

entries.sort((a, b) => {
  if (a.segments.length === 0) return -1
  if (b.segments.length === 0) return 1

  const aDynamic = a.segments.some(isDynamicSegment)
  const bDynamic = b.segments.some(isDynamicSegment)
  if (aDynamic !== bDynamic) {
    return aDynamic ? 1 : -1
  }

  // 通配符路由排在最后
  const aWildcard = a.segments.some(isWildcardSegment)
  const bWildcard = b.segments.some(isWildcardSegment)
  if (aWildcard !== bWildcard) {
    return aWildcard ? 1 : -1
  }

  return a.segments.join('/').localeCompare(b.segments.join('/'))
})

// 远程路由既用于独立运行的 data router，也通过 useRoutes 嵌入宿主。
// useRoutes 不处理 RouteObject.lazy，因此这里用 React.lazy 包装页面，
// 两种场景都能正常按需加载（由外层的 Suspense 兜底）。
export const autoRoutes: RouteObject[] = entries.map(({ segments, loader }) => {
  const Component = lazy(loader)

  return segments.length === 0
    ? { index: true, Component }
    : { path: segments.join('/'), Component }
})
