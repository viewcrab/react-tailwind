import { Activity, useState, type ReactNode } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'

/** 最多缓存的页面数量，超出后按访问顺序淘汰最早的页面 */
const MAX_CACHE = 10

/**
 * 远程应用（独立运行时）的路由级 KeepAlive，实现方式与宿主一致。
 *
 * 以 pathname 为缓存键，离开页面时用 <Activity mode="hidden"> 隐藏而不是卸载，
 * 返回时组件状态、DOM 都会保留。
 *
 * 注意：嵌入宿主时由宿主的 KeepAliveOutlet 负责缓存，这里不需要重复处理。
 */
export default function KeepAliveOutlet() {
  const { pathname } = useLocation()
  const outlet = useOutlet()

  const [cache, setCache] = useState<Map<string, ReactNode>>(() => new Map())

  if (!cache.has(pathname)) {
    const next = new Map(cache)
    next.set(pathname, outlet)

    while (next.size > MAX_CACHE) {
      const oldestKey = next.keys().next().value
      if (oldestKey === undefined || oldestKey === pathname) {
        break
      }
      next.delete(oldestKey)
    }

    setCache(next)
  }

  return (
    <>
      {Array.from(cache, ([key, node]) => (
        <Activity
          key={key}
          name={key}
          mode={key === pathname ? 'visible' : 'hidden'}
        >
          {node}
        </Activity>
      ))}
    </>
  )
}
