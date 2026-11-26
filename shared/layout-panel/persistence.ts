import type { LayoutRegistry } from './registry'
import { createId } from './tree'
import type { LayoutNode } from './types'

export const STORAGE_VERSION = 1
export const DEFAULT_STORAGE_KEY = 'layout-panel:root'

/** 防御异常深的持久化数据导致递归栈溢出 */
const MAX_DEPTH = 50

interface StoredLayout {
  version: number
  root: LayoutNode
}

function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null
    }
    return window.localStorage
  } catch {
    return null
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function sanitizeNode(
  value: unknown,
  registry: LayoutRegistry,
  seenIds: Set<string>,
  depth: number,
): LayoutNode | null {
  if (depth > MAX_DEPTH || !isRecord(value)) {
    return null
  }

  const type = typeof value.type === 'string' ? value.type : ''
  const definition = registry.get(type)
  if (!definition) {
    return null
  }

  const rawProps = isRecord(value.props) ? value.props : {}
  const props = definition.normalizeProps
    ? definition.normalizeProps(rawProps)
    : { ...definition.defaultProps, ...rawProps }

  const rawId = typeof value.id === 'string' ? value.id : ''
  const id = rawId && !seenIds.has(rawId) ? rawId : createId()
  seenIds.add(id)

  const children: LayoutNode[] = []
  if (definition.canHaveChildren && Array.isArray(value.children)) {
    for (const child of value.children) {
      const sanitized = sanitizeNode(child, registry, seenIds, depth + 1)
      if (sanitized) {
        children.push(sanitized)
      }
    }
  }

  return { id, type, props, children }
}

/**
 * 校正外部 / 持久化数据：
 * - 丢弃未知 type 的节点；
 * - 合并默认 props 并执行 normalizeProps；
 * - 补齐缺失 id，并把重复 id 重新生成；
 * - 非容器节点的 children 会被丢弃。
 */
export function sanitizeLayout(
  value: unknown,
  registry: LayoutRegistry,
): LayoutNode | null {
  return sanitizeNode(value, registry, new Set<string>(), 0)
}

export function saveLayout(key: string, root: LayoutNode): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    const payload: StoredLayout = { version: STORAGE_VERSION, root }
    storage.setItem(key, JSON.stringify(payload))
  } catch {
    // 存储不可用（隐私模式 / 配额不足）时静默跳过
  }
}

export function loadLayout(
  key: string,
  registry: LayoutRegistry,
): LayoutNode | null {
  const storage = getStorage()
  if (!storage) {
    return null
  }
  try {
    const raw = storage.getItem(key)
    if (!raw) {
      return null
    }
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== STORAGE_VERSION) {
      return null
    }
    return sanitizeLayout(parsed.root, registry)
  } catch {
    return null
  }
}

export function clearLayout(key: string): void {
  const storage = getStorage()
  if (!storage) {
    return
  }
  try {
    storage.removeItem(key)
  } catch {
    // 忽略
  }
}
