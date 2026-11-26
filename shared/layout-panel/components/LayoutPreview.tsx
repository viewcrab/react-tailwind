import type { CSSProperties, ReactNode } from 'react'

import { defaultRegistry } from '../registry'
import type { LayoutRegistry } from '../registry'
import type { LayoutNode } from '../types'

interface PreviewNodeProps {
  node: LayoutNode
  registry: LayoutRegistry
  parent?: LayoutNode
  isRoot: boolean
}

/**
 * 只读预览节点：复用组件定义的 style / render，
 * 但不渲染编辑器专属的边框、工具条、空容器提示等。
 * 预览节点按“独立的根”处理（忽略 flex-grow），宽度默认撑满预览画布。
 */
function PreviewNode({ node, registry, parent, isRoot }: PreviewNodeProps) {
  const definition = registry.get(node.type)

  if (!definition) {
    return null
  }

  const children = node.children.map((child) => (
    <PreviewNode
      key={child.id}
      node={child}
      registry={registry}
      parent={node}
      isRoot={false}
    />
  ))

  const content: ReactNode = definition.render
    ? definition.render({ node, children, isRoot, preview: true })
    : children

  return (
    <div
      style={definition.style?.(node, { isRoot, parent })}
      data-preview-node-type={node.type}
    >
      {content}
    </div>
  )
}

export interface LayoutPreviewProps {
  node: LayoutNode
  registry?: LayoutRegistry
  className?: string
  style?: CSSProperties
}

/**
 * 布局预览：干净地渲染节点及其子树，不带编辑态 UI。
 * 背景使用棋盘格，便于观察 rgba 透明度。
 */
export default function LayoutPreview({
  node,
  registry = defaultRegistry,
  className,
  style,
}: LayoutPreviewProps) {
  return (
    <div
      className={['lnp-preview', className].filter(Boolean).join(' ')}
      style={style}
    >
      <div className="lnp-preview__canvas">
        <PreviewNode node={node} registry={registry} isRoot />
      </div>
    </div>
  )
}
