import { describe, expect, it } from 'vitest'

import {
  cloneWithNewIds,
  countNodes,
  createId,
  createNode,
  duplicateNode,
  findNode,
  findParent,
  findPath,
  insertChild,
  isDescendant,
  moveNode,
  removeNode,
  reorderNode,
  updateNodeProps,
} from './tree'
import type { LayoutNode, LayoutNodeDefinition } from './types'

const definition: LayoutNodeDefinition = {
  type: 'flex',
  label: 'Flex',
  canHaveChildren: true,
  defaultProps: { direction: 'column', flex: 1, gap: 8 },
}

function makeNode(id: string, children: LayoutNode[] = []): LayoutNode {
  return {
    id,
    type: 'flex',
    props: { direction: 'column', flex: 1, gap: 8 },
    children,
  }
}

function makeTree() {
  return makeNode('root', [
    makeNode('a', [makeNode('b'), makeNode('c')]),
    makeNode('d'),
  ])
}

function idsOf(node: LayoutNode): string[] {
  return [node.id, ...node.children.flatMap(idsOf)]
}

describe('createId / createNode', () => {
  it('生成唯一 id', () => {
    const ids = new Set([createId(), createId(), createId()])
    expect(ids.size).toBe(3)
  })

  it('合并默认 props 与传入 props', () => {
    const node = createNode(definition, { flex: 2, direction: 'row' })
    expect(node.type).toBe('flex')
    expect(node.props).toEqual({ direction: 'row', flex: 2, gap: 8 })
    expect(node.children).toEqual([])
  })
})

describe('查找', () => {
  it('findNode 返回节点，未命中返回 null', () => {
    const tree = makeTree()
    expect(findNode(tree, 'c')?.id).toBe('c')
    expect(findNode(tree, 'missing')).toBeNull()
  })

  it('findParent 返回父节点与下标，根节点返回 null', () => {
    const tree = makeTree()
    expect(findParent(tree, 'b')).toMatchObject({ index: 0 })
    expect(findParent(tree, 'b')?.parent.id).toBe('a')
    expect(findParent(tree, 'root')).toBeNull()
  })

  it('findPath 返回从根到节点的路径', () => {
    const tree = makeTree()
    expect(findPath(tree, 'c').map((node) => node.id)).toEqual([
      'root',
      'a',
      'c',
    ])
    expect(findPath(tree, 'root').map((node) => node.id)).toEqual(['root'])
    expect(findPath(tree, 'missing')).toEqual([])
  })

  it('isDescendant 判断子树关系', () => {
    const tree = makeTree()
    expect(isDescendant(tree, 'a', 'c')).toBe(true)
    expect(isDescendant(tree, 'a', 'd')).toBe(false)
    expect(isDescendant(tree, 'missing', 'd')).toBe(false)
  })
})

describe('updateNodeProps', () => {
  it('更新目标节点且不修改原树', () => {
    const tree = makeTree()
    const next = updateNodeProps(tree, 'b', { flex: 3 })
    expect(findNode(next, 'b')?.props.flex).toBe(3)
    expect(findNode(tree, 'b')?.props.flex).toBe(1)
    expect(next).not.toBe(tree)
    // 未命中的分支保持引用
    expect(findNode(next, 'd')).toBe(findNode(tree, 'd'))
  })

  it('未命中时返回原引用', () => {
    const tree = makeTree()
    expect(updateNodeProps(tree, 'missing', { flex: 2 })).toBe(tree)
  })
})

describe('insertChild / removeNode', () => {
  it('按索引插入子节点', () => {
    const tree = makeTree()
    const next = insertChild(tree, 'a', makeNode('x'), 1)
    expect(next.children[0].children.map((node) => node.id)).toEqual([
      'b',
      'x',
      'c',
    ])
  })

  it('索引越界时追加到末尾', () => {
    const tree = makeTree()
    const next = insertChild(tree, 'a', makeNode('x'), 99)
    expect(next.children[0].children.map((node) => node.id)).toEqual([
      'b',
      'c',
      'x',
    ])
  })

  it('删除节点及其子树', () => {
    const tree = makeTree()
    const next = removeNode(tree, 'a')
    expect(next.children.map((node) => node.id)).toEqual(['d'])
    expect(findNode(next, 'b')).toBeNull()
  })

  it('根节点不可删除', () => {
    const tree = makeTree()
    expect(removeNode(tree, 'root')).toBe(tree)
  })
})

describe('moveNode', () => {
  it('移到兄弟节点之前 / 之后', () => {
    const tree = makeTree()
    expect(
      moveNode(tree, 'b', 'd', 'before').children.map((node) => node.id),
    ).toEqual(['a', 'b', 'd'])

    const after = moveNode(tree, 'b', 'd', 'after')
    expect(after.children.map((node) => node.id)).toEqual(['a', 'd', 'b'])
  })

  it('移到另一个容器内部', () => {
    const tree = makeTree()
    const next = moveNode(tree, 'c', 'd', 'inside')
    expect(findNode(next, 'd')?.children.map((node) => node.id)).toEqual(['c'])
    expect(findNode(next, 'a')?.children.map((node) => node.id)).toEqual(['b'])
  })

  it('拒绝移入自身后代', () => {
    const tree = makeTree()
    expect(moveNode(tree, 'a', 'c', 'inside')).toBe(tree)
    expect(moveNode(tree, 'a', 'b', 'before')).toBe(tree)
  })

  it('拒绝根节点移动、自身移动与不可容纳目标的 inside', () => {
    const tree = makeTree()
    expect(moveNode(tree, 'root', 'a', 'after')).toBe(tree)
    expect(moveNode(tree, 'b', 'b', 'after')).toBe(tree)
    expect(
      moveNode(tree, 'b', 'd', 'inside', (node) => node.id !== 'd'),
    ).toBe(tree)
  })

  it('根节点只能作为 inside 目标', () => {
    const tree = makeTree()
    expect(moveNode(tree, 'd', 'root', 'before')).toBe(tree)
    expect(
      moveNode(tree, 'd', 'root', 'inside').children.map((node) => node.id),
    ).toEqual(['a', 'd'])
  })
})

describe('reorderNode', () => {
  it('同级上移 / 下移', () => {
    const tree = makeTree()
    expect(reorderNode(tree, 'c', -1).children[0].children.map((n) => n.id)).toEqual([
      'c',
      'b',
    ])
    expect(reorderNode(tree, 'a', 1).children.map((n) => n.id)).toEqual([
      'd',
      'a',
    ])
  })

  it('越界或根节点时保持不变', () => {
    const tree = makeTree()
    expect(reorderNode(tree, 'a', -1)).toBe(tree)
    expect(reorderNode(tree, 'd', 1)).toBe(tree)
    expect(reorderNode(tree, 'root', 1)).toBe(tree)
  })
})

describe('duplicateNode / cloneWithNewIds', () => {
  it('复制子树并为所有节点生成新 id，插入到原节点之后', () => {
    const tree = makeTree()
    const next = duplicateNode(tree, 'a')
    expect(next.children.map((node) => node.id)[0]).toBe('a')
    expect(next.children).toHaveLength(3)

    const copy = next.children[1]
    expect(copy.id).not.toBe('a')
    expect(copy.children).toHaveLength(2)
    expect(copy.children[0].id).not.toBe('b')
    expect(findNode(next, 'a')?.children).toHaveLength(2)
    expect(countNodes(copy)).toBe(3)
  })

  it('根节点不可复制', () => {
    const tree = makeTree()
    expect(duplicateNode(tree, 'root')).toBe(tree)
  })

  it('cloneWithNewIds 不共享 props 引用', () => {
    const tree = makeTree()
    const clone = cloneWithNewIds(tree)
    expect(clone.id).not.toBe(tree.id)
    expect(clone.props).not.toBe(tree.props)
    expect(idsOf(clone).every((id) => !idsOf(tree).includes(id))).toBe(true)
  })
})
