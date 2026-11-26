import type { DragEvent } from 'react'

import type { LayoutRegistry } from '../registry'
import type { DropTarget, LayoutNode } from '../types'
import NodeToolbar from './NodeToolbar'

interface LayoutNodeViewProps {
  node: LayoutNode
  registry: LayoutRegistry
  /** 父节点，根节点为 undefined；用于按父级主轴计算尺寸 */
  parent?: LayoutNode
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
  onAddChild: (id: string) => void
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
  onDelete,
  onDuplicate,
  onMove,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: LayoutNodeViewProps) {
  const definition = registry.get(node.type)

  const children = node.children.map((child) => (
    <LayoutNodeView
      key={child.id}
      node={child}
      registry={registry}
      parent={node}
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
  const content = definition.render
    ? definition.render({ node, children, isRoot })
    : children

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    event.stopPropagation()
    onDragOver(node.id, event)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.stopPropagation()
    onDrop(node.id, event)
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
      style={definition.style?.(node, { isRoot, parent })}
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

      {readOnly ? null : (
        <NodeToolbar
          node={node}
          definition={definition}
          isRoot={isRoot}
          visible={hovered || selected || dragging || editingId === node.id}
          canHaveChildren={definition.canHaveChildren}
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
