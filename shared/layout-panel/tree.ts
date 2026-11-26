import type {
  DropPosition,
  LayoutNode,
  LayoutNodeDefinition,
} from './types'

let idSeed = 0

/** 生成节点 id：优先 crypto.randomUUID，不可用时退回时间戳 + 递增序号 */
export function createId(): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID()
  }
  idSeed += 1
  return `lnp-${Date.now().toString(36)}-${idSeed.toString(36)}`
}

/** 按组件定义创建节点，props 与默认值合并（保留定义的具体 Props 类型） */
export function createNode<P extends object>(
  definition: LayoutNodeDefinition<P>,
  props: Partial<P> = {},
): LayoutNode {
  return {
    id: createId(),
    type: definition.type,
    props: {
      ...definition.defaultProps,
      ...props,
    } as unknown as Record<string, unknown>,
    children: [],
  }
}

export function findNode(root: LayoutNode, id: string): LayoutNode | null {
  if (root.id === id) {
    return root
  }
  for (const child of root.children) {
    const found = findNode(child, id)
    if (found) {
      return found
    }
  }
  return null
}

/** 返回从根节点到目标节点的路径（含两端）；未命中返回空数组 */
export function findPath(root: LayoutNode, id: string): LayoutNode[] {
  if (root.id === id) {
    return [root]
  }
  for (const child of root.children) {
    const path = findPath(child, id)
    if (path.length > 0) {
      return [root, ...path]
    }
  }
  return []
}

/** 查找节点的父节点与在兄弟中的下标（根节点返回 null） */
export function findParent(
  root: LayoutNode,
  id: string,
): { parent: LayoutNode; index: number } | null {
  for (let index = 0; index < root.children.length; index += 1) {
    const child = root.children[index]
    if (child.id === id) {
      return { parent: root, index }
    }
    const nested = findParent(child, id)
    if (nested) {
      return nested
    }
  }
  return null
}

/**
 * 以不可变方式更新指定节点。
 * 只重建命中路径上的节点；未命中时返回原引用，便于配合 memo 判断。
 */
export function updateNode(
  root: LayoutNode,
  id: string,
  updater: (node: LayoutNode) => LayoutNode,
): LayoutNode {
  if (root.id === id) {
    return updater(root)
  }

  let changed = false
  const children = root.children.map((child) => {
    const next = updateNode(child, id, updater)
    if (next !== child) {
      changed = true
    }
    return next
  })

  return changed ? { ...root, children } : root
}

export function updateNodeProps(
  root: LayoutNode,
  id: string,
  patch: Record<string, unknown>,
): LayoutNode {
  return updateNode(root, id, (node) => ({
    ...node,
    props: { ...node.props, ...patch },
  }))
}

/** 在指定父节点下插入子节点；index 省略时追加到末尾 */
export function insertChild(
  root: LayoutNode,
  parentId: string,
  node: LayoutNode,
  index?: number,
): LayoutNode {
  return updateNode(root, parentId, (parent) => {
    const children = [...parent.children]
    const at =
      index === undefined
        ? children.length
        : Math.max(0, Math.min(index, children.length))
    children.splice(at, 0, node)
    return { ...parent, children }
  })
}

/** 返回 node 的新副本；若 id 命中该节点则返回 null（用于内部递归删除） */
function removeNodeInternal(node: LayoutNode, id: string): LayoutNode | null {
  if (node.id === id) {
    return null
  }

  let changed = false
  const children: LayoutNode[] = []
  for (const child of node.children) {
    const next = removeNodeInternal(child, id)
    if (next === null) {
      changed = true
      continue
    }
    if (next !== child) {
      changed = true
    }
    children.push(next)
  }

  return changed ? { ...node, children } : node
}

/** 删除节点及其子树；根节点不可删除，命中根时返回原树 */
export function removeNode(root: LayoutNode, id: string): LayoutNode {
  if (root.id === id) {
    return root
  }
  return removeNodeInternal(root, id) ?? root
}

/** 判断 nodeId 是否位于 ancestorId 的子树中 */
export function isDescendant(
  root: LayoutNode,
  ancestorId: string,
  nodeId: string,
): boolean {
  const ancestor = findNode(root, ancestorId)
  if (!ancestor) {
    return false
  }

  const stack = [...ancestor.children]
  while (stack.length > 0) {
    const current = stack.pop()
    if (!current) {
      continue
    }
    if (current.id === nodeId) {
      return true
    }
    stack.push(...current.children)
  }
  return false
}

/**
 * 移动节点。
 * - 先摘除、再在剪枝后的树中定位目标，避免同父级移动时索引偏移；
 * - 拒绝移动到自身、自身后代、根节点，以及不可容纳子节点的 inside 目标。
 */
export function moveNode(
  root: LayoutNode,
  id: string,
  targetId: string,
  position: DropPosition,
  canAcceptChildren: (node: LayoutNode) => boolean = () => true,
): LayoutNode {
  if (id === targetId || root.id === id) {
    return root
  }

  const target = findNode(root, targetId)
  if (!target || isDescendant(root, id, targetId)) {
    return root
  }

  // 根节点没有兄弟，只能作为 inside 目标
  if (targetId === root.id && position !== 'inside') {
    return root
  }

  if (position === 'inside' && !canAcceptChildren(target)) {
    return root
  }

  const source = findNode(root, id)
  if (!source) {
    return root
  }

  const pruned = removeNode(root, id)
  const targetAfterPrune = findNode(pruned, targetId)
  if (!targetAfterPrune) {
    return root
  }

  if (position === 'inside') {
    return insertChild(pruned, targetId, source)
  }

  const location = findParent(pruned, targetId)
  if (!location) {
    return root
  }
  const index = position === 'before' ? location.index : location.index + 1
  return insertChild(pruned, location.parent.id, source, index)
}

/** 在同级兄弟中上移 / 下移（-1 上移，1 下移） */
export function reorderNode(
  root: LayoutNode,
  id: string,
  offset: -1 | 1,
): LayoutNode {
  if (root.id === id) {
    return root
  }

  const location = findParent(root, id)
  if (!location) {
    return root
  }

  const targetIndex = location.index + offset
  if (targetIndex < 0 || targetIndex >= location.parent.children.length) {
    return root
  }

  const siblingId = location.parent.children[targetIndex].id
  return moveNode(
    root,
    id,
    siblingId,
    offset < 0 ? 'before' : 'after',
  )
}

/** 深拷贝节点并为整棵子树重新生成 id */
export function cloneWithNewIds(node: LayoutNode): LayoutNode {
  return {
    id: createId(),
    type: node.type,
    props: { ...node.props },
    children: node.children.map(cloneWithNewIds),
  }
}

/** 复制节点（含子树），插入到原节点之后；根节点不可复制 */
export function duplicateNode(root: LayoutNode, id: string): LayoutNode {
  if (root.id === id) {
    return root
  }

  const source = findNode(root, id)
  const location = findParent(root, id)
  if (!source || !location) {
    return root
  }

  const copy = cloneWithNewIds(source)
  return insertChild(root, location.parent.id, copy, location.index + 1)
}

/** 统计节点数量（含根），演示与测试用 */
export function countNodes(root: LayoutNode): number {
  return 1 + root.children.reduce((total, child) => total + countNodes(child), 0)
}
