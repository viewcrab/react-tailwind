import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import LayoutPanel from './components/LayoutPanel'
import type { LayoutNode } from './types'

function makeTree(): LayoutNode {
  return {
    id: 'root',
    type: 'flex',
    props: { direction: 'row', flex: 1, gap: 8 },
    children: [
      {
        id: 'left',
        type: 'flex',
        props: { direction: 'column', flex: 2, gap: 8 },
        children: [
          {
            id: 'left-a',
            type: 'flex',
            props: { direction: 'column', flex: 1, gap: 0 },
            children: [],
          },
          {
            id: 'left-b',
            type: 'flex',
            props: { direction: 'column', flex: 1, gap: 0 },
            children: [],
          },
        ],
      },
      {
        id: 'right',
        type: 'flex',
        props: { direction: 'column', flex: 1, gap: 8 },
        children: [],
      },
    ],
  }
}

function nodeEl(container: HTMLElement, id: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`[data-node-id="${id}"]`)
  if (!element) {
    throw new Error(`未找到节点 ${id}`)
  }
  return element
}

function toolbarOf(element: HTMLElement): HTMLElement {
  const toolbar = Array.from(element.children).find((child) =>
    child.classList.contains('lnp-node__toolbar'),
  )
  if (!(toolbar instanceof HTMLElement)) {
    throw new Error('未找到节点工具条')
  }
  return toolbar
}

function childIds(element: HTMLElement): string[] {
  return Array.from(element.children)
    .filter(
      (child): child is HTMLElement =>
        child instanceof HTMLElement && child.hasAttribute('data-node-id'),
    )
    .map((child) => child.getAttribute('data-node-id') ?? '')
}

function createDataTransfer(): DataTransfer {
  const store = new Map<string, string>()
  return {
    effectAllowed: 'all',
    dropEffect: 'none',
    setData: (format: string, value: string) => {
      store.set(format, value)
    },
    getData: (format: string) => store.get(format) ?? '',
    clearData: () => {
      store.clear()
    },
    setDragImage: () => {},
  } as unknown as DataTransfer
}

function renderPanel(
  overrides: Partial<Parameters<typeof LayoutPanel>[0]> = {},
) {
  return render(
    <LayoutPanel
      defaultValue={makeTree()}
      storageKey={false}
      {...overrides}
    />,
  )
}

function hover(element: HTMLElement) {
  fireEvent.mouseMove(element)
}

beforeEach(() => {
  localStorage.clear()
})

describe('LayoutPanel 渲染与属性编辑', () => {
  it('渲染整棵 flex 树并应用布局样式', () => {
    const { container } = renderPanel()
    expect(container.querySelectorAll('[data-node-id]')).toHaveLength(5)
    expect(nodeEl(container, 'left').style.flexDirection).toBe('column')
    expect(nodeEl(container, 'root').style.flexDirection).toBe('row')
  })

  it('悬浮显示工具条，点击齿轮打开属性抽屉并实时生效', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const left = nodeEl(container, 'left')

    hover(left)
    expect(left).toHaveAttribute('data-hovered', 'true')
    expect(toolbarOf(left)).toHaveAttribute('data-visible', 'true')

    fireEvent.click(within(toolbarOf(left)).getByLabelText('设置'))

    expect(await screen.findByText('Flex 容器 属性')).toBeInTheDocument()

    const rowOption = screen.getByText('横向 row')
    fireEvent.click(rowOption.closest('label') ?? rowOption)

    await waitFor(() => {
      expect(left.style.flexDirection).toBe('row')
    })
    expect(onChange).toHaveBeenCalled()
    expect(onChange.mock.lastCall?.[0].children[0].props.direction).toBe('row')
  })

  it('在属性面板输入文字后直接渲染到组件内', async () => {
    const user = userEvent.setup()
    const { container } = renderPanel()
    const right = nodeEl(container, 'right')

    hover(right)
    fireEvent.click(within(toolbarOf(right)).getByLabelText('设置'))

    const textarea = await screen.findByPlaceholderText('留空则不显示文字')
    await user.type(textarea, '标题文字')

    // 抽屉里的 textarea 也会包含相同文本，这里限定在节点内查找
    expect(await within(right).findByText('标题文字')).toBeInTheDocument()
    expect(within(right).queryByText(/空容器/)).toBeNull()
  })

  it('通过 antd Select 设置两轴对齐，并通过颜色控件设置背景色', async () => {
    const { container } = renderPanel()
    const left = nodeEl(container, 'left')

    hover(left)
    fireEvent.click(within(toolbarOf(left)).getByLabelText('设置'))
    await screen.findByText('Flex 容器 属性')

    const [justifySelect] = screen.getAllByRole('combobox')
    fireEvent.mouseDown(justifySelect)
    fireEvent.click(await screen.findByText('居中 center'))
    await waitFor(() => {
      expect(left.style.justifyContent).toBe('center')
    })

    const [backgroundInput] = screen.getAllByPlaceholderText(/未设置/)
    fireEvent.change(backgroundInput, { target: { value: '#ff0000' } })
    expect(left.style.backgroundColor).toMatch(/#ff0000|rgb\(255, 0, 0\)/)

    // 透明度滑杆输出 rgba
    const [alphaRange] = screen.getAllByLabelText('透明度')
    fireEvent.change(alphaRange, { target: { value: '50' } })
    expect(left.style.backgroundColor).toBe('rgba(255, 0, 0, 0.5)')
  })

  it('点击预览按钮以只读方式展示节点内容', async () => {
    const tree = makeTree()
    tree.children[1] = {
      ...tree.children[1],
      props: {
        ...tree.children[1].props,
        text: '预览文字',
        background: 'rgba(255, 0, 0, 0.5)',
      },
    }

    const { container } = render(
      <LayoutPanel defaultValue={tree} storageKey={false} />,
    )
    const right = nodeEl(container, 'right')

    hover(right)
    fireEvent.click(within(toolbarOf(right)).getByLabelText('预览'))

    expect(await screen.findByText('Flex 容器 预览')).toBeInTheDocument()

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByText('预览文字')).toBeInTheDocument()
    // 预览不带编辑器 UI
    expect(dialog.querySelector('.lnp-node')).toBeNull()
    expect(dialog.querySelector('.lnp-node__toolbar')).toBeNull()
    expect(within(dialog).queryByText(/空容器/)).toBeNull()

    const previewRoot = dialog.querySelector(
      '[data-preview-node-type="flex"]',
    ) as HTMLElement
    expect(previewRoot.style.backgroundColor).toBe('rgba(255, 0, 0, 0.5)')
  })

  it('根节点没有拖动 / 更多操作，但可以添加子节点', () => {
    const { container } = renderPanel()
    const root = nodeEl(container, 'root')
    hover(root)
    const toolbar = toolbarOf(root)

    expect(within(toolbar).queryByLabelText('更多操作')).toBeNull()
    expect(within(toolbar).queryByLabelText('拖动排序')).toBeNull()
    expect(within(toolbar).queryByLabelText('删除')).toBeNull()
    expect(within(toolbar).getByLabelText('添加子节点')).toBeInTheDocument()
    expect(within(toolbar).getByLabelText('预览')).toBeInTheDocument()
    expect(within(toolbar).getByLabelText('设置')).toBeInTheDocument()
  })

  it('只读模式不渲染工具条', () => {
    const { container } = renderPanel({ readOnly: true })
    expect(container.querySelector('.lnp-node__toolbar')).toBeNull()
  })
})

describe('节点操作', () => {
  it('添加子节点', () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const right = nodeEl(container, 'right')

    hover(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )

    expect(right.children.length).toBeGreaterThan(0)
    expect(onChange).toHaveBeenCalledTimes(1)
    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[1].children).toHaveLength(1)
  })

  it('通过更多菜单上移节点', async () => {
    const { container } = renderPanel()
    const left = nodeEl(container, 'left')
    const leftB = nodeEl(container, 'left-b')

    hover(leftB)
    fireEvent.click(within(toolbarOf(leftB)).getByLabelText('更多操作'))
    fireEvent.click(await screen.findByText('上移'))

    await waitFor(() => {
      expect(childIds(left)).toEqual(['left-b', 'left-a'])
    })
  })

  it('通过更多菜单复制节点', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })

    hover(nodeEl(container, 'left'))
    fireEvent.click(
      within(toolbarOf(nodeEl(container, 'left'))).getByLabelText('更多操作'),
    )
    fireEvent.click(await screen.findByText('复制'))

    await waitFor(() => {
      const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
      expect(nextRoot.children).toHaveLength(3)
    })
  })

  it('删除没有子组件的节点直接生效', () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const leftA = nodeEl(container, 'left-a')

    hover(leftA)
    fireEvent.click(within(toolbarOf(leftA)).getByLabelText('删除'))

    expect(onChange).toHaveBeenCalledTimes(1)
    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[0].children.map((node) => node.id)).toEqual([
      'left-b',
    ])
  })

  it('删除含子组件的节点会先提示，取消则不删除', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const left = nodeEl(container, 'left')

    hover(left)
    fireEvent.click(within(toolbarOf(left)).getByLabelText('删除'))

    expect(await screen.findByText('删除该组件？')).toBeInTheDocument()
    expect(
      screen.getByText(/该组件包含 2 个嵌套子组件/),
    ).toBeInTheDocument()

    // antd 会在两个中文字之间自动插入空格
    fireEvent.click(screen.getByRole('button', { name: /取\s*消/ }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('删除含子组件的节点确认后生效', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const left = nodeEl(container, 'left')

    hover(left)
    fireEvent.click(within(toolbarOf(left)).getByLabelText('删除'))
    fireEvent.click(await screen.findByRole('button', { name: '确认删除' }))

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1)
    })
    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children.map((node) => node.id)).toEqual(['right'])
  })
})

describe('拖拽', () => {
  it('把节点拖入另一个容器', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const leftB = nodeEl(container, 'left-b')
    const right = nodeEl(container, 'right')

    hover(leftB)
    const dataTransfer = createDataTransfer()
    fireEvent.dragStart(
      within(toolbarOf(leftB)).getByLabelText('拖动排序'),
      { dataTransfer },
    )
    fireEvent.dragOver(right, { dataTransfer })
    fireEvent.drop(right, { dataTransfer })

    await waitFor(() => {
      const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
      expect(nextRoot.children[0].children.map((node) => node.id)).toEqual([
        'left-a',
      ])
      expect(nextRoot.children[1].children.map((node) => node.id)).toEqual([
        'left-b',
      ])
    })
  })
})

describe('持久化', () => {
  it('卸载后重新挂载会从 localStorage 恢复', async () => {
    const first = render(
      <LayoutPanel defaultValue={makeTree()} storageKey="layout-panel:test" />,
    )
    const right = nodeEl(first.container, 'right')
    hover(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )
    await waitFor(() => {
      expect(localStorage.getItem('layout-panel:test')).toBeTruthy()
    })
    first.unmount()

    const second = render(
      <LayoutPanel storageKey="layout-panel:test" />,
    )
    expect(
      second.container.querySelectorAll('[data-node-id]'),
    ).toHaveLength(6)
  })
})
