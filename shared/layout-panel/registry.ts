import { flexDefinition } from './nodes/flex'
import { createId, createNode } from './tree'
import type { LayoutNode, LayoutNodeDefinition } from './types'

export interface LayoutRegistry {
  get(type: string): LayoutNodeDefinition | undefined
  list(): LayoutNodeDefinition[]
  register(definition: LayoutNodeDefinition): LayoutRegistry
}

/**
 * 注册表统一使用 `LayoutNodeDefinition<Record<string, unknown>>`（props 擦除）。
 *
 * 这是整个模块**唯一**的类型擦除点：各组件定义在自身文件内保持具体 Props 类型，
 * 注册时通过 defineNode 收窄为擦除类型，避免在业务代码里使用 any。
 */
export function defineNode<P extends object>(
  definition: LayoutNodeDefinition<P>,
): LayoutNodeDefinition {
  return definition as unknown as LayoutNodeDefinition
}

export function createLayoutRegistry(
  definitions: LayoutNodeDefinition[] = [],
): LayoutRegistry {
  const map = new Map<string, LayoutNodeDefinition>()
  for (const definition of definitions) {
    map.set(definition.type, definition)
  }

  const registry: LayoutRegistry = {
    get: (type) => map.get(type),
    list: () => Array.from(map.values()),
    register: (definition) => {
      map.set(definition.type, definition)
      return registry
    },
  }

  return registry
}

/** 内置组件类型：后续新增组件在这里追加即可 */
export const defaultRegistry = createLayoutRegistry([
  defineNode(flexDefinition),
])

function pickDefinition(
  registry: LayoutRegistry,
): LayoutNodeDefinition | undefined {
  return registry.get('flex') ?? registry.list()[0]
}

/** 创建面板默认根节点（优先 flex，其次是注册表中的第一个组件） */
export function createDefaultRoot(
  registry: LayoutRegistry = defaultRegistry,
): LayoutNode {
  const definition = pickDefinition(registry)
  if (definition) {
    return createNode(definition)
  }
  return { id: createId(), type: 'flex', props: {}, children: [] }
}

/** 创建默认子节点（“添加子节点”操作使用） */
export function createDefaultChild(
  registry: LayoutRegistry,
): LayoutNode | null {
  const definition = pickDefinition(registry)
  return definition ? createNode(definition) : null
}
