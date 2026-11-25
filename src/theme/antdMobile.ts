import { createRoot, type Root } from 'react-dom/client'
import { unstableSetRender } from 'antd-mobile/es/utils/unstable-render'

import 'antd-mobile/es/global'

import '@shared/styles/antd-mobile.css'

/**
 * antd-mobile v5 全局样式 + React 19 兼容。
 *
 * 1. 先引入组件库自带的 global.css（CSS 变量默认值、body/链接基础样式），
 *    再引入项目的变量映射与基础样式覆盖；
 * 2. v5 的 Toast / Modal 等命令式组件通过 ReactDOM.render 挂载，
 *    React 19 已移除该 API，需要使用 unstableSetRender 换成 createRoot。
 *
 * 使用方式：在用到 antd-mobile 的页面/组件中 import '@/theme/antdMobile'。
 */

const roots = new WeakMap<Element | DocumentFragment, Root>()

unstableSetRender((node, container) => {
  let root = roots.get(container)

  if (!root) {
    root = createRoot(container)
    roots.set(container, root)
  }

  root.render(node)

  return async () => {
    // 等待本次渲染提交后再卸载，避免 antd-mobile 卸载时的竞态
    await Promise.resolve()
    const current = roots.get(container)
    if (current) {
      current.unmount()
      roots.delete(container)
    }
  }
})
