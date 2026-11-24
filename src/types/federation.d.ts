/** Module Federation 远程模块类型声明 */

declare module 'remoteApp/RemoteWidget' {
  import type { ComponentType } from 'react'

  const RemoteWidget: ComponentType
  export default RemoteWidget
}

declare module 'remoteApp/RemoteRoutes' {
  import type { ComponentType } from 'react'

  interface RemoteRoutesProps {
    /** 在宿主中的挂载前缀，如 /remote */
    basePath?: string
  }

  const RemoteRoutes: ComponentType<RemoteRoutesProps>
  export default RemoteRoutes
}
