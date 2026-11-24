/**
 * 约定式路由的路径生成规则（纯函数，便于单元测试）。
 *
 *   src/pages/index.page.tsx                 -> /
 *   src/pages/company/index.page.tsx         -> /company
 *   src/pages/company/[id]/index.page.tsx    -> /company/:id
 *   src/pages/new.list.[id].page.tsx         -> /new/list/:id
 *   src/pages/index.[id].page.tsx            -> /:id
 *   src/pages/_.page.tsx                     -> /*（通配符）
 *   src/pages/company/_.page.tsx             -> /company/*（通配符）
 */

const PAGES_PREFIX = /^\/?src\/pages\//
const DYNAMIC_SEGMENT = /^\[(.+)\]$/
const WILDCARD_SEGMENT = '_'
const WILDCARD = '*'

/**
 * 片段转换：
 *   [id] -> :id（[:id] 也会被规范化为 :id）
 *   _    -> *（通配符，匹配剩余路径）
 */
export function toRouteSegment(segment: string): string {
  if (segment === WILDCARD_SEGMENT) {
    return WILDCARD
  }

  const match = segment.match(DYNAMIC_SEGMENT)
  if (!match) {
    return segment
  }
  return `:${match[1].replace(/^:/, '')}`
}

/** /src/pages/company/[id]/index.page.tsx -> ['company', ':id'] */
export function toPathSegments(filePath: string): string[] {
  const relativePath = filePath
    .replace(PAGES_PREFIX, '')
    .replace(/^\/+/, '')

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

export function isDynamicSegment(segment: string): boolean {
  return segment.startsWith(':')
}

export function isWildcardSegment(segment: string): boolean {
  return segment === WILDCARD
}
