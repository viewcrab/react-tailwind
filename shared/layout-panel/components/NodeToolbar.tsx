import { Dropdown, Popconfirm } from 'antd'
import type { MenuProps } from 'antd'
import type { DragEvent } from 'react'

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CopyIcon,
  DragIcon,
  EyeIcon,
  GearIcon,
  MoreIcon,
  PlusIcon,
  TrashIcon,
} from '../icons'
import { countNodes } from '../tree'
import type { LayoutNode, LayoutNodeDefinition } from '../types'

interface NodeToolbarProps {
  node: LayoutNode
  definition: LayoutNodeDefinition
  isRoot: boolean
  visible: boolean
  canHaveChildren: boolean
  /** 可添加的子组件类型（不含 root） */
  childTypes: { type: string; label: string }[]
  onOpenSettings: (id: string) => void
  onPreview: (id: string) => void
  onAddChild: (id: string, type: string) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onMove: (id: string, offset: -1 | 1) => void
  onDragStart: (id: string, event: DragEvent<HTMLElement>) => void
  onDragEnd: () => void
}

const MENU_ITEMS: MenuProps['items'] = [
  { key: 'up', label: '上移', icon: <ArrowUpIcon /> },
  { key: 'down', label: '下移', icon: <ArrowDownIcon /> },
  { type: 'divider' },
  { key: 'duplicate', label: '复制', icon: <CopyIcon /> },
]

export default function NodeToolbar({
  node,
  definition,
  isRoot,
  visible,
  canHaveChildren,
  childTypes,
  onOpenSettings,
  onPreview,
  onAddChild,
  onDelete,
  onDuplicate,
  onMove,
  onDragStart,
  onDragEnd,
}: NodeToolbarProps) {
  const handleMenuClick: MenuProps['onClick'] = ({ key, domEvent }) => {
    domEvent.stopPropagation()
    if (key === 'up') {
      onMove(node.id, -1)
    } else if (key === 'down') {
      onMove(node.id, 1)
    } else if (key === 'duplicate') {
      onDuplicate(node.id)
    }
  }

  const descendantCount = countNodes(node) - 1

  const renderDeleteButton = (onClick?: () => void) => (
    <button
      type="button"
      className="lnp-node__toolbar-btn lnp-node__toolbar-btn--danger"
      aria-label="删除"
      title="删除"
      onClick={
        onClick
          ? (event) => {
              event.stopPropagation()
              onClick()
            }
          : undefined
      }
    >
      <TrashIcon />
    </button>
  )

  return (
    <div
      className="lnp-node__toolbar"
      data-visible={visible ? 'true' : undefined}
      onClick={(event) => {
        event.stopPropagation()
      }}
      role="toolbar"
      aria-label={`${definition.label} 操作`}
    >
      {isRoot ? null : (
        <button
          type="button"
          className="lnp-node__toolbar-btn lnp-node__toolbar-btn--drag"
          aria-label="拖动排序"
          title="拖动排序"
          draggable
          onDragStart={(event) => {
            onDragStart(node.id, event)
          }}
          onDragEnd={onDragEnd}
          onClick={(event) => {
            event.stopPropagation()
          }}
        >
          <DragIcon />
        </button>
      )}

      {canHaveChildren && childTypes.length > 0 ? (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{
            items: childTypes.map((item) => ({
              key: item.type,
              label: item.label,
            })),
            onClick: ({ key, domEvent }) => {
              domEvent.stopPropagation()
              onAddChild(node.id, key)
            },
          }}
        >
          <button
            type="button"
            className="lnp-node__toolbar-btn"
            aria-label="添加子节点"
            title="添加子节点"
            aria-haspopup="menu"
          >
            <PlusIcon />
          </button>
        </Dropdown>
      ) : null}

      {isRoot ? null : (
        <Dropdown
          trigger={['click']}
          placement="bottomRight"
          menu={{ items: MENU_ITEMS, onClick: handleMenuClick }}
        >
          <button
            type="button"
            className="lnp-node__toolbar-btn"
            aria-label="更多操作"
            title="更多操作"
            aria-haspopup="menu"
          >
            <MoreIcon />
          </button>
        </Dropdown>
      )}

      {isRoot ? null : descendantCount > 0 ? (
        <Popconfirm
          title="删除该组件？"
          description={`该组件包含 ${descendantCount} 个嵌套子组件，删除后不可恢复。`}
          okText="确认删除"
          cancelText="取消"
          okButtonProps={{ danger: true }}
          placement="bottomRight"
          onConfirm={() => {
            onDelete(node.id)
          }}
        >
          {renderDeleteButton()}
        </Popconfirm>
      ) : (
        renderDeleteButton(() => {
          onDelete(node.id)
        })
      )}

      <button
        type="button"
        className="lnp-node__toolbar-btn"
        aria-label="预览"
        title="预览"
        onClick={(event) => {
          event.stopPropagation()
          onPreview(node.id)
        }}
      >
        <EyeIcon />
      </button>

      <button
        type="button"
        className="lnp-node__toolbar-btn"
        aria-label="设置"
        title="设置"
        onClick={(event) => {
          event.stopPropagation()
          onOpenSettings(node.id)
        }}
      >
        <GearIcon />
      </button>
    </div>
  )
}
