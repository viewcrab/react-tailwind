import type {
  DragEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'

import type { VariableScope } from '../expression'
import type { LayoutRegistry } from '../registry'
import { computeResizeSize } from '../resize'
import type { DropTarget, LayoutNode } from '../types'
import NodeToolbar from './NodeToolbar'

interface LayoutNodeViewProps {
  node: LayoutNode
  registry: LayoutRegistry
  /** 父节点，根节点为 undefined；用于按父级主轴计算尺寸 */
  parent?: LayoutNode
  /** 根作用域，用于 {{var}} 插值 */
  scope?: VariableScope
  isRoot?: boolean
  readOnly?: boolean
  showMeta?: boolean
  hoveredId: string | null
  selectedId: string | null
  editingId: string | null
  draggingId: string | null
  dropTarget: DropTarget | null
  onOpenSettings: (id: string) => void
  onPreview: (id: string) => void
  onAddChild: (id: string, type: string) => void
  onParamChange?: (name: string, value: string) => void
  /** 拖动缩放手柄修改节点宽高（只包含组件支持的尺寸） */
  onResizeNode?: (id: string, size: { width?: number; height?: number }) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onMove: (id: string, offset: -1 | 1) => void
  onDragStart: (id: string, event: DragEvent<HTMLElement>) => void
  onDragOver: (id: string, event: DragEvent<HTMLElement>) => void
  onDrop: (id: string, event: DragEvent<HTMLElement>) => void
  onDragEnd: () => void
}

export default function LayoutNodeView({
  node,
  registry,
  parent,
  scope,
  isRoot = false,
  readOnly = false,
  showMeta = false,
  hoveredId,
  selectedId,
  editingId,
  draggingId,
  dropTarget,
  onOpenSettings,
  onPreview,
  onAddChild,
  onParamChange,
  onResizeNode,
  onDelete,
  onDuplicate,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: LayoutNodeViewProps) {
  const definition = registry.get(node.type)
  const childTypes = registry
    .list()
    .filter((item) => item.type !== 'root')
    .map((item) => ({ type: item.type, label: item.label }))

  const children = node.children.map((child) => (
    <LayoutNodeView
      key={child.id}
      node={child}
      registry={registry}
      parent={node}
      scope={scope}
      isRoot={false}
      readOnly={readOnly}
      showMeta={showMeta}
      hoveredId={hoveredId}
      selectedId={selectedId}
      editingId={editingId}
      draggingId={draggingId}
      dropTarget={dropTarget}
      onOpenSettings={onOpenSettings}
      onPreview={onPreview}
      onAddChild={onAddChild}
      onParamChange={onParamChange}
      onResizeNode={onResizeNode}
      onDelete={onDelete}
      onDuplicate={onDuplicate}
      onMove={onMove}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
    />
  ))

  if (!definition) {
    return (
      <div
        className="lnp-node lnp-node--unknown"
        data-node-id={node.id}
        data-node-type={node.type}
      >
        <span className="lnp-node__unknown">
          未知组件类型：{node.type || '(空)'}
        </span>
        {children}
      </div>
    )
  }

  const hovered = hoveredId === node.id
  const selected = selectedId === node.id
  const dragging = draggingId === node.id
  const drop = dropTarget && dropTarget.id === node.id ? dropTarget : null
  const resizeMode = definition.resizable
  const content = definition.render
    ? definition.render({ node, children, isRoot, scope, onParamChange })
    : children

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.stopPropagation()
    onDragOver(node.id, event)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.stopPropagation()
    onDrop(node.id, event)
  }

  /** 拖动右下角手柄调整宽高（按组件支持的方向写回） */
  const handleResizeStart = (event: ReactPointerEvent<HTMLElement>) => {
    if (readOnly || !onResizeNode || !resizeMode) {
      return
    }
    event.preventDefault()
    event.stopPropagation()

    const wrapper = event.currentTarget.closest<HTMLElement>('[data-node-id]')
    if (!wrapper) {
      return
    }

    const rect = wrapper.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY

    const handleMove = (moveEvent: globalThis.PointerEvent) => {
      moveEvent.preventDefault()
      onResizeNode(
        node.id,
        computeResizeSize({
          mode: resizeMode,
          startWidth: rect.width,
          startHeight: rect.height,
          startX,
          startY,
          clientX: moveEvent.clientX,
          clientY: moveEvent.clientY,
        }),
      )
    }
    const handleEnd = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleEnd)
      window.removeEventListener('pointercancel', handleEnd)
    }

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleEnd)
    window.addEventListener('pointercancel', handleEnd)
  }

  return (
    <div
      className={[
        'lnp-node',
        `lnp-node--${node.type}`,
        isRoot ? 'lnp-node--root' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={definition.style?.(node, { isRoot, parent, scope })}
      data-node-id={node.id}
      data-node-type={node.type}
      data-hovered={hovered ? 'true' : undefined}
      data-selected={selected ? 'true' : undefined}
      data-dragging={dragging ? 'true' : undefined}
      data-drop={drop ? drop.position : undefined}
      onDragOver={readOnly ? undefined : handleDragOver}
      onDrop={readOnly ? undefined : handleDrop}
    >
      {content}

      {showMeta ? (
        <span className="lnp-node__meta">{definition.label}</span>
      ) : null}

      {selected && !readOnly && resizeMode && onResizeNode ? (
        <span
          className="lnp-node__resize-handle"
          data-resize-mode={resizeMode}
          role="separator"
          aria-label="拖动调整宽高"
          title="拖动调整宽高"
          onPointerDown={handleResizeStart}
        />
      ) : null}

      {readOnly ? null : (
        <NodeToolbar
          node={node}
          definition={definition}
          isRoot={isRoot}
          visible={selected || dragging || editingId === node.id}
          canHaveChildren={definition.canHaveChildren}
          childTypes={childTypes}
          onOpenSettings={onOpenSettings}
          onPreview={onPreview}
          onAddChild={onAddChild}
          onDelete={onDelete}
          onDuplicate={onDuplicate}
          onMove={onMove}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        />
      )}

      {drop && drop.position !== 'inside' ? (
        <span
          className={`lnp-drop-line lnp-drop-line--${drop.position}`}
          aria-hidden="true"
        />
      ) : null}

      {drop && drop.position === 'inside' ? (
        <span className="lnp-drop-inside" aria-hidden="true" />
      ) : null}
    </div>
  )
}
