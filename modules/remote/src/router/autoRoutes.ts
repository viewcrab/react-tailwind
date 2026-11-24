import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

import {
  isDynamicSegment,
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

  return a.segments.join('/').localeCompare(b.segments.join('/'))
})

export const autoRoutes: RouteObject[] = entries.map(({ segments, loader }) => {
  const lazy = () => loader().then((mod) => ({ Component: mod.default }))

  return segments.length === 0
    ? { index: true, lazy }
    : { path: segments.join('/'), lazy }
})
