import { createContext, useContext, type ReactNode } from 'react'
import {
  Link,
  NavLink,
  type LinkProps,
  type NavLinkProps,
} from 'react-router-dom'

/**
 * 远程应用的路径前缀：
 * - 独立运行时为空字符串（/about、/list/1）
 * - 被宿主挂载到 /remote 时由宿主传入 "/remote"（/remote/about、/remote/list/1）
 */
const RemoteBaseContext = createContext('')

interface RemoteBaseProviderProps {
  basePath: string
  children: ReactNode
}

export function RemoteBaseProvider({
  basePath,
  children,
}: RemoteBaseProviderProps) {
  return (
    <RemoteBaseContext.Provider value={basePath}>
      {children}
    </RemoteBaseContext.Provider>
  )
}

/** 把远程内部路径转换为当前挂载位置下的实际路径 */
export function useRemotePath(path: string): string {
  const basePath = useContext(RemoteBaseContext)
  if (!basePath) {
    return path
  }
  return path === '/' ? basePath : `${basePath}${path}`
}

interface RemoteLinkProps extends Omit<LinkProps, 'to'> {
  to: string
}

export function RemoteLink({ to, ...rest }: RemoteLinkProps) {
  return <Link to={useRemotePath(to)} {...rest} />
}

interface RemoteNavLinkProps extends Omit<NavLinkProps, 'to'> {
  to: string
}

export function RemoteNavLink({ to, ...rest }: RemoteNavLinkProps) {
  return <NavLink to={useRemotePath(to)} {...rest} />
}
