import { beforeEach, describe, expect, it } from 'vitest'

import {
  STORAGE_VERSION,
  clearLayout,
  loadLayout,
  sanitizeLayout,
  saveLayout,
} from './persistence'
import type { LayoutRegistry } from './registry'
import type { LayoutNode, LayoutNodeDefinition } from './types'

const flexDefinition: LayoutNodeDefinition = {
  type: 'flex',
  label: 'Flex',
  canHaveChildren: true,
  defaultProps: { direction: 'column', flex: 1, gap: 8 },
  normalizeProps: (raw) => ({
    direction: raw.direction === 'row' ? 'row' : 'column',
    flex: typeof raw.flex === 'number' ? raw.flex : 1,
    gap: typeof raw.gap === 'number' ? raw.gap : 8,
  }),
}

const textDefinition: LayoutNodeDefinition = {
  type: 'text',
  label: '文本',
  canHaveChildren: false,
  defaultProps: { value: '' },
}

const definitions = [flexDefinition, textDefinition]

const registry: LayoutRegistry = {
  get: (type) => definitions.find((definition) => definition.type === type),
  list: () => definitions,
  register: () => registry,
}

const KEY = 'layout-panel:test'

function makeRoot(): LayoutNode {
  return {
    id: 'root',
    type: 'flex',
    props: { direction: 'row', flex: 1, gap: 12 },
    children: [
      {
        id: 'col',
        type: 'flex',
        props: { direction: 'column', flex: 2, gap: 8 },
        children: [],
      },
    ],
  }
}

describe('saveLayout / loadLayout', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('保存后可完整读回', () => {
    saveLayout(KEY, makeRoot())
    const loaded = loadLayout(KEY, registry)
    expect(loaded).toEqual(makeRoot())
  })

  it('没有数据时返回 null', () => {
    expect(loadLayout(KEY, registry)).toBeNull()
  })

  it('JSON 损坏时返回 null', () => {
    localStorage.setItem(KEY, '{broken')
    expect(loadLayout(KEY, registry)).toBeNull()
  })

  it('版本不匹配时返回 null', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ version: STORAGE_VERSION + 1, root: makeRoot() }),
    )
    expect(loadLayout(KEY, registry)).toBeNull()
  })

  it('clearLayout 删除存储', () => {
    saveLayout(KEY, makeRoot())
    clearLayout(KEY)
    expect(loadLayout(KEY, registry)).toBeNull()
  })
})

describe('sanitizeLayout', () => {
  it('丢弃未知类型节点与未知根节点', () => {
    const root = {
      ...makeRoot(),
      children: [
        ...makeRoot().children,
        { id: 'x', type: 'unknown', props: {}, children: [] },
      ],
    }
    const sanitized = sanitizeLayout(root, registry)
    expect(sanitized?.children.map((node) => node.id)).toEqual(['col'])
    expect(sanitizeLayout({ id: 'x', type: 'unknown', props: {} }, registry)).toBeNull()
  })

  it('合并默认 props 并执行 normalizeProps', () => {
    const sanitized = sanitizeLayout(
      {
        id: 'root',
        type: 'flex',
        props: { direction: 'invalid', flex: 'oops' },
        children: [],
      },
      registry,
    )
    expect(sanitized?.props).toEqual({ direction: 'column', flex: 1, gap: 8 })
  })

  it('非容器节点的 children 会被丢弃', () => {
    const sanitized = sanitizeLayout(
      {
        id: 'text',
        type: 'text',
        props: {},
        children: [{ id: 'child', type: 'flex', props: {}, children: [] }],
      },
      registry,
    )
    expect(sanitized?.children).toEqual([])
  })

  it('重复 id 会重新生成，缺失 id 会补齐', () => {
    const sanitized = sanitizeLayout(
      {
        id: 'same',
        type: 'flex',
        props: {},
        children: [
          { id: 'same', type: 'text', props: {}, children: [] },
          { type: 'text', props: {}, children: [] },
        ],
      },
      registry,
    )
    const ids = [
      sanitized?.id,
      ...(sanitized?.children.map((node) => node.id) ?? []),
    ]
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true)
  })

  it('过深的数据会被截断', () => {
    let node: Record<string, unknown> = {
      id: 'leaf',
      type: 'flex',
      props: {},
      children: [],
    }
    for (let depth = 0; depth < 60; depth += 1) {
      node = {
        id: `n-${depth}`,
        type: 'flex',
        props: {},
        children: [node],
      }
    }
    const sanitized = sanitizeLayout(node, registry)
    expect(sanitized).not.toBeNull()
    // 深度限制为 50，超过的部分被丢弃
    let current = sanitized
    let depth = 0
    while (current && current.children.length > 0) {
      current = current.children[0]
      depth += 1
    }
    expect(depth).toBe(50)
  })
})
