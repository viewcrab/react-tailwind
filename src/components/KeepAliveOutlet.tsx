import { Activity, createContext, useState, type ReactNode } from 'react'
import { useLocation, useOutlet } from 'react-router-dom'

/**
 * 提供给缓存页面的当前缓存键（host pathname）。
 * 嵌套路由（如 Module Federation 远程路由）可以据此固定自己的 location，
 * 避免被隐藏后仍跟随全局 location 重新匹配、导致页面被卸载。
 */
export const KeepAlivePathContext = createContext<string | null>(null)

/** 最多缓存的页面数量，超出后按访问顺序淘汰最早的页面 */
const MAX_CACHE = 10

/**
 * 路由级 KeepAlive：
 * 以 pathname 为缓存键，离开页面时用 <Activity mode="hidden"> 隐藏而不是卸载，
 * 返回时组件状态、DOM、滚动位置（页面内）都会保留。
 *
 * 基于 React 19.2+ 内置的 <Activity>：
 * 隐藏期间 DOM 保留、副作用会被暂停，重新显示时副作用重新执行。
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
          <KeepAlivePathContext.Provider value={key}>
            {node}
          </KeepAlivePathContext.Provider>
        </Activity>
      ))}
    </>
  )
}
