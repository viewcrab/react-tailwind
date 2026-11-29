import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, DragEvent, MouseEvent } from 'react'
import { createPortal } from 'react-dom'

import type { ApiExecutor } from '../api'
import { DEFAULT_STORAGE_KEY, loadLayout, saveLayout } from '../persistence'
import {
  createChildNode,
  createDefaultRoot,
  defaultRegistry,
} from '../registry'
import type { LayoutRegistry } from '../registry'
import {
  buildScope,
  getRootApis,
  getRootConfig,
  getRootVariables,
} from '../rootConfig'
import {
  duplicateNode,
  findNode,
  findPath,
  insertChild,
  isDescendant,
  moveNode,
  removeNode,
  reorderNode,
  updateNode,
  updateNodeProps,
} from '../tree'
import type {
  DropPosition,
  DropTarget,
  LayoutNode,
  RootProps,
} from '../types'
import LayoutNodeView from './LayoutNodeView'
import PreviewModal from './PreviewModal'
import SettingsDrawer from './SettingsDrawer'

import '../layout-panel.css'

export interface LayoutPanelProps {
  /** 受控布局树；传入后由父级负责更新 */
  value?: LayoutNode
  /** 非受控初始值；localStorage 有数据时优先恢复存储值 */
  defaultValue?: LayoutNode
  onChange?: (next: LayoutNode) => void
  /** localStorage key；false 关闭持久化 */
  storageKey?: string | false
  registry?: LayoutRegistry
  readOnly?: boolean
  className?: string
  style?: CSSProperties
  /** 展示节点类型角标（演示 / 调试） */
  showMeta?: boolean
  /** 外部传入的根参数，覆盖根节点参数的默认值 */
  params?: Record<string, string>
  /** 自定义接口执行器（默认使用 @shared/http） */
  apiExecutor?: ApiExecutor
}

export default function LayoutPanel({
  value,
  defaultValue,
  onChange,
  storageKey = DEFAULT_STORAGE_KEY,
  registry = defaultRegistry,
  readOnly = false,
  className,
  style,
  showMeta = false,
  params,
  apiExecutor,
}: LayoutPanelProps) {
  const [internalRoot, setInternalRoot] = useState<LayoutNode>(() => {
    if (storageKey !== false) {
      const stored = loadLayout(storageKey, registry)
      if (stored) {
        return stored
      }
    }
    return defaultValue ?? createDefaultRoot(registry)
  })

  const root = value ?? internalRoot
  /** 同步维护最新根节点：同一事件里连续写多个参数时避免互相覆盖 */
  const rootRef = useRef(root)
  rootRef.current = root
  const scope = useMemo(() => buildScope(root, params), [root, params])

  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  /** 右键菜单：位置 + 从根到当前节点的层级路径 */
  const [contextMenu, setContextMenu] = useState<{
    x: number
    y: number
    ids: string[]
  } | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null)

  const canAcceptChildren = (node: LayoutNode): boolean =>
    registry.get(node.type)?.canHaveChildren ?? false

  const commit = (next: LayoutNode) => {
    rootRef.current = next
    if (value === undefined) {
      setInternalRoot(next)
    }
    if (storageKey !== false) {
      saveLayout(storageKey, next)
    }
    onChange?.(next)
  }

  const pruneSelection = (next: LayoutNode) => {
    setSelectedId((current) =>
      current && findNode(next, current) ? current : null,
    )
    setEditingId((current) =>
      current && findNode(next, current) ? current : null,
    )
    setHoveredId((current) =>
      current && findNode(next, current) ? current : null,
    )
  }

  const addChild = (parentId: string, type: string) => {
    const child = createChildNode(registry, type)
    if (!child) {
      return
    }
    const next = insertChild(root, parentId, child)
    if (next === root) {
      return
    }
    commit(next)
    setSelectedId(child.id)
  }

  const deleteNode = (id: string) => {
    const next = removeNode(root, id)
    if (next === root) {
      return
    }
    commit(next)
    pruneSelection(next)
  }

  const duplicate = (id: string) => {
    const next = duplicateNode(root, id)
    if (next !== root) {
      commit(next)
    }
  }

  const moveSibling = (id: string, offset: -1 | 1) => {
    const next = reorderNode(root, id, offset)
    if (next !== root) {
      commit(next)
    }
  }

  const updateProps = (id: string, patch: Record<string, unknown>) => {
    const next = updateNodeProps(root, id, patch)
    if (next !== root) {
      commit(next)
    }
  }

  /** 拖拽手柄调整节点宽高（拖拽结果按 px 写回） */
  const resizeNode = (
    id: string,
    size: { width?: number; height?: number },
  ) => {
    const base = rootRef.current
    const patch: Record<string, unknown> = { ...size }
    if (size.width !== undefined) {
      patch.widthUnit = 'px'
    }
    if (size.height !== undefined) {
      patch.heightUnit = 'px'
    }
    const next = updateNodeProps(base, id, patch)
    if (next !== base) {
      commit(next)
    }
  }

  /** 输入类组件写回根参数：参数不存在时自动创建 */
  const updateParam = (name: string, value: string) => {
    const base = rootRef.current
    const next = updateNode(base, base.id, (node) => {
      if (node.type !== 'root') {
        return node
      }
      const config = node.props as Partial<RootProps>
      const params = Array.isArray(config.params) ? config.params : []
      const exists = params.some((entry) => entry.key === name)
      const nextParams = exists
        ? params.map((entry) =>
            entry.key === name ? { ...entry, value } : entry,
          )
        : [...params, { key: name, value }]

      return { ...node, props: { ...node.props, params: nextParams } }
    })

    if (next !== base) {
      commit(next)
    }
  }

  const resolveDropPosition = (
    target: LayoutNode,
    targetIsRoot: boolean,
    rect: DOMRect,
    clientX: number,
    clientY: number,
  ): DropPosition => {
    // 根节点没有兄弟，只能落到内部
    if (targetIsRoot) {
      return 'inside'
    }

    const definition = registry.get(target.type)
    const orientation = definition?.dropOrientation?.(target) ?? 'vertical'
    const size = orientation === 'horizontal' ? rect.width : rect.height
    const offset =
      orientation === 'horizontal' ? clientX - rect.left : clientY - rect.top
    const ratio = size > 0 ? offset / size : 0.5

    if (!canAcceptChildren(target)) {
      return ratio < 0.5 ? 'before' : 'after'
    }
    if (ratio < 0.25) {
      return 'before'
    }
    if (ratio > 0.75) {
      return 'after'
    }
    return 'inside'
  }

  const handleDragStart = (id: string, event: DragEvent<HTMLElement>) => {
    setDraggingId(id)
    setDropTarget(null)

    const dataTransfer = event.dataTransfer
    if (dataTransfer) {
      dataTransfer.effectAllowed = 'move'
      try {
        dataTransfer.setData('text/plain', id)
      } catch {
        // 部分环境（如测试桩）不支持
      }
    }

    const wrapper = event.currentTarget.closest<HTMLElement>('[data-node-id]')
    if (
      wrapper &&
      dataTransfer &&
      typeof dataTransfer.setDragImage === 'function'
    ) {
      try {
        dataTransfer.setDragImage(wrapper, 16, 16)
      } catch {
        // 忽略
      }
    }
  }

  const handleDragOver = (id: string, event: DragEvent<HTMLElement>) => {
    if (!draggingId) {
      return
    }
    if (draggingId === id || isDescendant(root, draggingId, id)) {
      // 非法目标：清掉上一次的落点提示
      setDropTarget((current) => (current ? null : current))
      return
    }

    const target = findNode(root, id)
    if (!target) {
      return
    }

    event.preventDefault()
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move'
    }

    const rect = event.currentTarget.getBoundingClientRect()
    const position = resolveDropPosition(
      target,
      id === root.id,
      rect,
      event.clientX,
      event.clientY,
    )
    setDropTarget((current) =>
      current && current.id === id && current.position === position
        ? current
        : { id, position },
    )
  }

  const handleDrop = (id: string, event: DragEvent<HTMLElement>) => {
    event.preventDefault()

    const target = findNode(root, id)
    const rect = event.currentTarget.getBoundingClientRect()

    let sourceId = draggingId
    if (!sourceId && event.dataTransfer) {
      try {
        sourceId = event.dataTransfer.getData('text/plain') || null
      } catch {
        sourceId = null
      }
    }

    const position = target
      ? resolveDropPosition(target, id === root.id, rect, event.clientX, event.clientY)
      : 'inside'

    setDraggingId(null)
    setDropTarget(null)

    if (!sourceId || !target || sourceId === id) {
      return
    }

    const next = moveNode(root, sourceId, id, position, canAcceptChildren)
    if (next !== root) {
      commit(next)
    }
  }

  const handleDragEnd = () => {
    setDraggingId(null)
    setDropTarget(null)
  }

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (readOnly) {
      return
    }
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const element = target.closest<HTMLElement>('[data-node-id]')
    const id = element?.dataset.nodeId ?? null
    setHoveredId((current) => (current === id ? current : id))
  }

  const handleMouseLeave = () => {
    setHoveredId(null)
  }

  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if (readOnly) {
      return
    }
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const element = target.closest<HTMLElement>('[data-node-id]')
    setSelectedId(element?.dataset.nodeId ?? null)
  }

  /** 右键：计算从根到当前节点的层级路径并定位菜单 */
  const handleContextMenu = (event: MouseEvent<HTMLDivElement>) => {
    if (readOnly) {
      return
    }
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const element = target.closest<HTMLElement>('[data-node-id]')
    const id = element?.dataset.nodeId
    const ids = id ? findPath(root, id).map((node) => node.id) : []
    if (ids.length === 0) {
      setContextMenu(null)
      return
    }

    event.preventDefault()
    const maxX = window.innerWidth - 180
    const maxY = window.innerHeight - (ids.length * 36 + 16)
    setContextMenu({
      x: Math.max(8, Math.min(event.clientX, maxX)),
      y: Math.max(8, Math.min(event.clientY, maxY)),
      ids,
    })
  }

  // 菜单打开后：点击外部 / Esc / 滚动 / 缩放时关闭
  useEffect(() => {
    if (!contextMenu) {
      return
    }
    const close = () => {
      setContextMenu(null)
    }
    const onMouseDown = (event: globalThis.MouseEvent) => {
      // 只处理左键点击外部；右键用于打开/切换层级菜单
      if (event.button === 0) {
        close()
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
      }
    }

    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [contextMenu])

  // 抽屉 / 预览状态派生自当前树：节点被删除或替换后自动关闭
  const editingNode = editingId ? findNode(root, editingId) : null
  const editingDefinition = editingNode
    ? registry.get(editingNode.type)
    : undefined
  const previewNode = previewId ? findNode(root, previewId) : null

  return (
    <div
      className={['lnp-root', className].filter(Boolean).join(' ')}
      style={style}
      role="group"
      aria-label="自定义布局面板"
      data-readonly={readOnly ? 'true' : undefined}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onContextMenu={handleContextMenu}
    >
      <LayoutNodeView
        node={root}
        registry={registry}
        scope={scope}
        isRoot
        readOnly={readOnly}
        showMeta={showMeta}
        hoveredId={hoveredId}
        selectedId={selectedId}
        editingId={editingId}
        draggingId={draggingId}
        dropTarget={dropTarget}
        onOpenSettings={setEditingId}
        onPreview={setPreviewId}
        onAddChild={addChild}
        onParamChange={updateParam}
        onResizeNode={resizeNode}
        onDelete={deleteNode}
        onDuplicate={duplicate}
        onMove={moveSibling}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onDragEnd={handleDragEnd}
      />

      <SettingsDrawer
        node={editingNode}
        definition={editingDefinition}
        isRoot={Boolean(editingNode && editingNode.id === root.id)}
        apis={getRootApis(root)}
        params={getRootConfig(root).params ?? []}
        variables={getRootVariables(root)}
        onChange={updateProps}
        onClose={() => {
          setEditingId(null)
        }}
      />

      <PreviewModal
        node={previewNode}
        root={root}
        registry={registry}
        runtimeParams={params}
        executor={apiExecutor}
        onClose={() => {
          setPreviewId(null)
        }}
      />

      {contextMenu && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="lnp-context-menu"
              role="menu"
              aria-label="组件层级"
              style={{ left: contextMenu.x, top: contextMenu.y }}
              onMouseDown={(event) => {
                // 避免触发 window 上的“点击外部关闭”
                event.stopPropagation()
              }}
              onClick={(event) => {
                // 阻止冒泡到面板的 onClick（否则会把选中清空）
                event.stopPropagation()
              }}
              onContextMenu={(event) => {
                event.preventDefault()
              }}
            >
              {contextMenu.ids.map((id, index) => {
                const node = findNode(root, id)
                const definition = node ? registry.get(node.type) : undefined
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    className="lnp-context-menu__item"
                    style={{ paddingInlineStart: 10 + index * 12 }}
                    onClick={(event) => {
                      event.stopPropagation()
                      setSelectedId(id)
                      setContextMenu(null)
                    }}
                  >
                    {definition?.label ?? node?.type ?? '未知组件'}
                  </button>
                )
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
