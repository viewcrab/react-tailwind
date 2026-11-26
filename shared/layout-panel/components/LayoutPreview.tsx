import type { CSSProperties, ReactNode } from 'react'

import type { VariableScope } from '../expression'
import { defaultRegistry } from '../registry'
import type { LayoutRegistry } from '../registry'
import type { LayoutNode, TriggerApisHandler } from '../types'

interface PreviewNodeProps {
  node: LayoutNode
  registry: LayoutRegistry
  parent?: LayoutNode
  isRoot: boolean
  scope?: VariableScope
  onTriggerApis?: TriggerApisHandler
  onParamChange?: (name: string, value: string) => void
}

/** 读取节点绑定的接口名称（兼容旧的单接口字段） */
function readApiNames(node: LayoutNode): string[] {
  const { onClickApis, onClickApi } = node.props as {
    onClickApis?: unknown
    onClickApi?: unknown
  }

  if (Array.isArray(onClickApis)) {
    return onClickApis.filter(
      (item): item is string => typeof item === 'string' && item.length > 0,
    )
  }
  return typeof onClickApi === 'string' && onClickApi.length > 0
    ? [onClickApi]
    : []
}

/**
 * 只读预览节点：复用组件定义的 style / render，
 * 但不渲染编辑器专属的边框、工具条、空容器提示等。
 * 预览节点按“独立的根”处理（忽略 flex-grow），宽度默认撑满预览画布。
 * 绑定了 onClickApi 的节点在预览中可点击触发接口。
 */
function PreviewNode({
  node,
  registry,
  parent,
  isRoot,
  scope,
  onTriggerApis,
  onParamChange,
}: PreviewNodeProps) {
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
      scope={scope}
      onTriggerApis={onTriggerApis}
      onParamChange={onParamChange}
    />
  ))

  const content: ReactNode = definition.render
    ? definition.render({
        node,
        children,
        isRoot,
        preview: true,
        scope,
        onParamChange,
        onTriggerApis,
      })
    : children

  const apiNames = readApiNames(node)
  const interactive =
    definition.clickBinding !== false &&
    apiNames.length > 0 &&
    Boolean(onTriggerApis)

  const style: CSSProperties = {
    ...definition.style?.(node, { isRoot, parent, scope }),
    ...(interactive ? { cursor: 'pointer' } : null),
  }

  return (
    <div
      style={style}
      data-preview-node-type={node.type}
      data-preview-action={interactive ? apiNames.join(',') : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={
        interactive
          ? (event) => {
              event.stopPropagation()
              onTriggerApis?.(apiNames)
            }
          : undefined
      }
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                event.stopPropagation()
                onTriggerApis?.(apiNames)
              }
            }
          : undefined
      }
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
  /** 根作用域，用于 {{var}} 插值 */
  scope?: VariableScope
  /** 点击 / 输入变化时调用接口（可绑定多个接口） */
  onTriggerApis?: TriggerApisHandler
  /** 输入类组件写回运行时参数 */
  onParamChange?: (name: string, value: string) => void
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
  scope,
  onTriggerApis,
  onParamChange,
}: LayoutPreviewProps) {
  return (
    <div
      className={['lnp-preview', className].filter(Boolean).join(' ')}
      style={style}
    >
      <div className="lnp-preview__canvas">
        <PreviewNode
          node={node}
          registry={registry}
          isRoot
          scope={scope}
          onTriggerApis={onTriggerApis}
          onParamChange={onParamChange}
        />
      </div>
    </div>
  )
}
