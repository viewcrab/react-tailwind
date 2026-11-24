/**
 * 宿主侧的路由路径生成入口（与远程共用同一份实现）。
 *
 * 规则与用例见 shared/routePath.ts：
 *   index.page.tsx -> 当前目录首页
 *   [id].page.tsx  -> :id
 *   _.page.tsx     -> *（通配符）
 */
export {
  isDynamicSegment,
  isWildcardSegment,
  toPathSegments,
  toRouteSegment,
} from '../../shared/routePath'
