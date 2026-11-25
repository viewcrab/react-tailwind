import { createRoot, type Root } from 'react-dom/client'
import { unstableSetRender } from 'antd-mobile/es/utils/unstable-render'

/**
 * antd-mobile React 19 兼容。
 *
 * 样式部分已统一放入 base 层：
 *   - shared/styles/global.css 引入 antd-mobile/es/global 与变量映射；
 *   - 组件样式由 antd-mobile 组件自身按需引入。
 *
 * 这里只处理 v5 的 Toast / Modal 等命令式组件：
 * 它们通过 ReactDOM.render 挂载，React 19 已移除该 API，
 * 需要用 unstableSetRender 换成 createRoot。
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
