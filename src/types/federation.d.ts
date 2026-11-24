/** Module Federation 远程模块类型声明 */

declare module 'remoteApp/RemoteWidget' {
  import type { ComponentType } from 'react'

  const RemoteWidget: ComponentType
  export default RemoteWidget
}
