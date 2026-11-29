import { buttonDefinition } from './nodes/button'
import { datePickerDefinition } from './nodes/datePicker'
import { flexDefinition } from './nodes/flex'
import { inputDefinition } from './nodes/input'
import { listTableDefinition } from './nodes/listTable'
import { rootDefinition } from './nodes/root'
import { selectDefinition } from './nodes/select'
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

/** 内置组件类型：后续新增组件在这里追加即可（root 仅用于树根） */
export const defaultRegistry = createLayoutRegistry([
  defineNode(rootDefinition),
  defineNode(flexDefinition),
  defineNode(inputDefinition),
  defineNode(selectDefinition),
  defineNode(datePickerDefinition),
  defineNode(listTableDefinition),
  defineNode(buttonDefinition),
])

function pickRootDefinition(
  registry: LayoutRegistry,
): LayoutNodeDefinition | undefined {
  return registry.get('root') ?? registry.get('flex') ?? registry.list()[0]
}

function pickChildDefinition(
  registry: LayoutRegistry,
): LayoutNodeDefinition | undefined {
  return (
    registry.get('flex') ??
    registry.list().find((definition) => definition.type !== 'root')
  )
}

/** 创建面板默认根节点（优先 root，其次 flex 或注册表中的第一个组件） */
export function createDefaultRoot(
  registry: LayoutRegistry = defaultRegistry,
): LayoutNode {
  const definition = pickRootDefinition(registry)
  if (definition) {
    return createNode(definition)
  }
  return { id: createId(), type: 'root', props: {}, children: [] }
}

/** 创建默认子节点（“添加子节点”操作使用，不会创建 root） */
export function createDefaultChild(
  registry: LayoutRegistry,
): LayoutNode | null {
  const definition = pickChildDefinition(registry)
  return definition ? createNode(definition) : null
}

/** 按类型创建子节点；root 不允许作为子节点 */
export function createChildNode(
  registry: LayoutRegistry,
  type: string,
): LayoutNode | null {
  if (type === 'root') {
    return null
  }
  const definition = registry.get(type)
  return definition ? createNode(definition) : null
}
