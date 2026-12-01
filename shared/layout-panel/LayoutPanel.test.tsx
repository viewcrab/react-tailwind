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

/** 模拟鼠标移入，只触发 hover 态 */
function hover(element: HTMLElement) {
  fireEvent.mouseMove(element)
}

/** 选中节点（hover + 点击），工具条只在选中后显示 */
function activateNode(element: HTMLElement) {
  hover(element)
  fireEvent.click(element)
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

  it('右键显示组件层级，点击某一层可选中该节点', async () => {
    const { container } = renderPanel()
    const left = nodeEl(container, 'left')
    const leftB = nodeEl(container, 'left-b')

    fireEvent.contextMenu(leftB)
    const items = await screen.findAllByRole('menuitem')
    expect(items).toHaveLength(3)

    // 顺序：根 → left → left-b，点击第二项选中 left
    fireEvent.click(items[1])
    await waitFor(() => {
      expect(left).toHaveAttribute('data-selected', 'true')
    })
    expect(leftB).not.toHaveAttribute('data-selected')
  })

  it('悬浮不显示工具条，点击后显示并可打开属性抽屉', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const left = nodeEl(container, 'left')

    hover(left)
    expect(left).toHaveAttribute('data-hovered', 'true')
    expect(toolbarOf(left)).not.toHaveAttribute('data-visible')

    fireEvent.click(left)
    expect(left).toHaveAttribute('data-selected', 'true')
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

    activateNode(right)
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

    activateNode(left)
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

    activateNode(right)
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

  it('root 类型根节点不显示文字设置，提供参数 / 变量 / 接口', async () => {
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [],
        apis: [],
      },
      children: [],
    }
    const { container } = render(
      <LayoutPanel defaultValue={root} storageKey={false} />,
    )
    const rootEl = nodeEl(container, 'root')

    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('设置'))
    await screen.findByText('根布局 属性')

    expect(screen.queryByText('文字内容')).toBeNull()
    expect(screen.getByText('参数')).toBeInTheDocument()
    expect(screen.getByText('变量')).toBeInTheDocument()
    expect(screen.getByText('接口')).toBeInTheDocument()
  })

  it('root 变量参与插值，预览中点击可触发接口', async () => {
    const executor = vi.fn(async () => ({ ok: true }))
    const child: LayoutNode = {
      id: 'child',
      type: 'flex',
      props: {
        direction: 'column',
        flex: 1,
        gap: 0,
        text: '{{title}}',
        onClickApis: ['ping'],
      },
      children: [],
    }
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [{ key: 'title', value: '你好' }],
        apis: [
          {
            id: 'api',
            name: 'ping',
            method: 'GET',
            url: '/api/ping',
            params: [],
          },
        ],
      },
      children: [child],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    // 编辑器内文字已完成插值
    expect(screen.getByText('你好')).toBeInTheDocument()

    const childEl = nodeEl(container, 'child')
    activateNode(childEl)
    fireEvent.click(within(toolbarOf(childEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByText('你好'))

    await waitFor(() => {
      expect(executor).toHaveBeenCalledWith({
        method: 'GET',
        url: '/api/ping',
        params: undefined,
        data: undefined,
      })
    })
    expect(await screen.findByText(/调用成功/)).toBeInTheDocument()
  })

  it('一次点击可以触发多个接口', async () => {
    const executor = vi.fn(async (request) => ({ path: request.url }))
    const child: LayoutNode = {
      id: 'child',
      type: 'flex',
      props: {
        direction: 'column',
        flex: 1,
        gap: 0,
        text: 'click',
        onClickApis: ['a', 'b'],
      },
      children: [],
    }
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [],
        apis: [
          {
            id: 'a',
            name: 'a',
            method: 'GET',
            url: '/api/a',
            params: [],
          },
          {
            id: 'b',
            name: 'b',
            method: 'POST',
            url: '/api/b',
            params: [],
          },
        ],
      },
      children: [child],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    const childEl = nodeEl(container, 'child')
    activateNode(childEl)
    fireEvent.click(within(toolbarOf(childEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByText('click'))

    await waitFor(() => {
      expect(executor).toHaveBeenCalledTimes(2)
    })
    const urls = executor.mock.calls
      .map((call) => call[0].url)
      .sort()
    expect(urls).toEqual(['/api/a', '/api/b'])
    expect(await screen.findByText(/接口调用成功/)).toBeInTheDocument()
  })

  it('进入时自动执行标记了 autoRun 的接口', async () => {
    const executor = vi.fn(async () => ({ ok: true }))
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [],
        apis: [
          {
            id: 'init',
            name: 'init',
            method: 'GET',
            url: '/api/init',
            params: [],
            autoRun: true,
          },
          {
            id: 'manual',
            name: 'manual',
            method: 'GET',
            url: '/api/manual',
            params: [],
          },
        ],
      },
      children: [],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )
    const rootEl = nodeEl(container, 'root')
    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('预览'))

    await waitFor(() => {
      expect(executor).toHaveBeenCalledTimes(1)
    })
    expect(executor).toHaveBeenCalledWith({
      method: 'GET',
      url: '/api/init',
      params: undefined,
      data: undefined,
    })
  })

  it('接口返回值赋值给根变量后可参与插值', async () => {
    const executor = vi.fn(async () => 'RESULT')
    const child: LayoutNode = {
      id: 'child',
      type: 'flex',
      props: {
        direction: 'column',
        flex: 1,
        gap: 0,
        text: '{{result}}',
        onClickApis: ['ping'],
      },
      children: [],
    }
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [{ key: 'result', value: '' }],
        apis: [
          {
            id: 'api',
            name: 'ping',
            method: 'GET',
            url: '/api/ping',
            params: [],
            resultVariable: 'result',
          },
        ],
      },
      children: [child],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    const childEl = nodeEl(container, 'child')
    activateNode(childEl)
    fireEvent.click(within(toolbarOf(childEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const previewNode = dialog.querySelector('[data-preview-action="ping"]')
    expect(previewNode).not.toBeNull()
    fireEvent.click(previewNode as HTMLElement)

    await waitFor(() => {
      expect(executor).toHaveBeenCalledTimes(1)
    })
    // 返回值写入 result 变量，预览文字实时更新
    expect(await within(dialog).findByText('RESULT')).toBeInTheDocument()
  })

  it('code 为 0 时按字段映射赋值给变量', async () => {
    const executor = vi.fn(async () => ({
      code: 0,
      msg: 'ok',
      data: { title: '映射标题' },
    }))
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [{ key: 'title', value: '' }],
        apis: [
          {
            id: 'api',
            name: 'load',
            method: 'GET',
            url: '/api/load',
            params: [],
            resultMappings: [{ field: 'data.title', variable: 'title' }],
          },
        ],
      },
      children: [
        {
          id: 'child',
          type: 'flex',
          props: {
            direction: 'column',
            flex: 1,
            gap: 0,
            text: '{{title}}',
            onClickApis: ['load'],
          },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    const childEl = nodeEl(container, 'child')
    activateNode(childEl)
    fireEvent.click(within(toolbarOf(childEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const previewNode = dialog.querySelector('[data-preview-action="load"]')
    fireEvent.click(previewNode as HTMLElement)

    expect(await within(dialog).findByText('映射标题')).toBeInTheDocument()
    expect(await within(dialog).findByText(/code=0/)).toBeInTheDocument()
  })

  it('code 非 0 / 200 时不赋值并展示 msg', async () => {
    const executor = vi.fn(async () => ({
      code: 500,
      msg: '服务器错误',
      data: { title: '不应显示' },
    }))
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [{ key: 'title', value: '' }],
        apis: [
          {
            id: 'api',
            name: 'load',
            method: 'GET',
            url: '/api/load',
            params: [],
            resultMappings: [{ field: 'data.title', variable: 'title' }],
          },
        ],
      },
      children: [
        {
          id: 'child',
          type: 'flex',
          props: {
            direction: 'column',
            flex: 1,
            gap: 0,
            text: '{{title}}',
            onClickApis: ['load'],
          },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    const childEl = nodeEl(container, 'child')
    activateNode(childEl)
    fireEvent.click(within(toolbarOf(childEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const previewNode = dialog.querySelector('[data-preview-action="load"]')
    fireEvent.click(previewNode as HTMLElement)

    expect(await within(dialog).findByText(/服务器错误/)).toBeInTheDocument()
    expect(within(dialog).queryByText('不应显示')).toBeNull()
  })

  it('根节点没有拖动 / 更多操作，但可以添加子节点', () => {
    const { container } = renderPanel()
    const root = nodeEl(container, 'root')
    activateNode(root)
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
  it('通过添加菜单创建 Flex 子节点', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const right = nodeEl(container, 'right')

    activateNode(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )
    fireEvent.click(await screen.findByText('Flex 容器'))

    expect(right.children.length).toBeGreaterThan(0)
    expect(onChange).toHaveBeenCalledTimes(1)
    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[1].children).toHaveLength(1)
  })

  it('通过添加菜单创建输入框', async () => {
    const { container } = renderPanel()
    const right = nodeEl(container, 'right')

    activateNode(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )
    fireEvent.click(await screen.findByText('输入框'))

    expect(
      container.querySelectorAll('[data-node-id]'),
    ).toHaveLength(6)
    expect(container.querySelector('.lnp-input')).not.toBeNull()
  })

  it('通过更多菜单上移节点', async () => {
    const { container } = renderPanel()
    const left = nodeEl(container, 'left')
    const leftB = nodeEl(container, 'left-b')

    activateNode(leftB)
    fireEvent.click(within(toolbarOf(leftB)).getByLabelText('更多操作'))
    fireEvent.click(await screen.findByText('上移'))

    await waitFor(() => {
      expect(childIds(left)).toEqual(['left-b', 'left-a'])
    })
  })

  it('通过更多菜单复制节点', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })

    activateNode(nodeEl(container, 'left'))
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

    activateNode(leftA)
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

    activateNode(left)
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

    activateNode(left)
    fireEvent.click(within(toolbarOf(left)).getByLabelText('删除'))
    fireEvent.click(await screen.findByRole('button', { name: '确认删除' }))

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1)
    })
    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children.map((node) => node.id)).toEqual(['right'])
  })
})

describe('输入框组件', () => {
  function createInputRoot(): LayoutNode {
    return {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [{ key: 'keyword', value: '旧值' }],
        variables: [],
        apis: [],
      },
      children: [
        {
          id: 'input',
          type: 'input',
          props: { binding: 'keyword', placeholder: '请输入' },
          children: [],
        },
      ],
    }
  }

  it('失焦时去除前后空格并写回根参数', () => {
    const onChange = vi.fn()
    const { container } = render(
      <LayoutPanel
        defaultValue={createInputRoot()}
        storageKey={false}
        onChange={onChange}
      />,
    )

    const input = container.querySelector<HTMLInputElement>('.lnp-input')
    expect(input).not.toBeNull()
    expect(input?.value).toBe('旧值')

    fireEvent.change(input as HTMLInputElement, {
      target: { value: '  hello  ' },
    })
    fireEvent.blur(input as HTMLInputElement)

    expect((input as HTMLInputElement).value).toBe('hello')

    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    const params = (
      nextRoot.props as { params: { key: string; value?: string }[] }
    ).params
    expect(
      params.find((param) => param.key === 'keyword')?.value,
    ).toBe('hello')
  })

  it('内容变化时去除前后空格并依次调用多个接口', async () => {
    const executor = vi.fn(async (request) => ({ url: request.url }))
    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [{ key: 'keyword', value: '' }],
        variables: [],
        apis: [
          {
            id: 'search',
            name: 'search',
            method: 'GET',
            url: '/api/search',
            params: [{ key: 'q', value: '{{keyword}}' }],
          },
          {
            id: 'audit',
            name: 'audit',
            method: 'POST',
            url: '/api/audit',
            params: [],
          },
        ],
      },
      children: [
        {
          id: 'input',
          type: 'input',
          props: {
            binding: 'keyword',
            onChangeApis: ['search', 'audit'],
          },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )
    const rootEl = nodeEl(container, 'root')
    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const input = dialog.querySelector<HTMLInputElement>('.lnp-input')
    expect(input).not.toBeNull()

    // 只触发 change，不 blur；等待 300ms 防抖
    fireEvent.change(input as HTMLInputElement, {
      target: { value: '  abc  ' },
    })

    await waitFor(
      () => {
        expect(executor).toHaveBeenCalledTimes(2)
      },
      { timeout: 2000 },
    )

    const searchCall = executor.mock.calls.find(
      ([request]) => request.url === '/api/search',
    )
    expect(searchCall?.[0]).toEqual({
      method: 'GET',
      url: '/api/search',
      params: { q: 'abc' },
      data: undefined,
    })
    expect(executor.mock.calls.map(([request]) => request.url)).toContain(
      '/api/audit',
    )
    expect((input as HTMLInputElement).value).toBe('abc')
  })

  it('预览中输入框写回参数并驱动文字更新', async () => {
    const root = createInputRoot()
    root.children.push({
      id: 'text',
      type: 'flex',
      props: {
        direction: 'column',
        flex: 1,
        gap: 0,
        text: '{{keyword}}',
      },
      children: [],
    })

    const { container } = render(
      <LayoutPanel defaultValue={root} storageKey={false} />,
    )
    const rootEl = nodeEl(container, 'root')

    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const input = dialog.querySelector<HTMLInputElement>('.lnp-input')
    expect(input?.value).toBe('旧值')

    fireEvent.change(input as HTMLInputElement, {
      target: { value: ' 新值 ' },
    })
    fireEvent.blur(input as HTMLInputElement)

    await waitFor(() => {
      expect(within(dialog).getByText('新值')).toBeInTheDocument()
    })
  })
})

describe('拖拽缩放', () => {
  it('拖动缩放手柄修改宽高', () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const left = nodeEl(container, 'left')
    activateNode(left)

    const handle = left.querySelector('.lnp-node__resize-handle')
    expect(handle).not.toBeNull()

    fireEvent.pointerDown(handle as HTMLElement, {
      clientX: 100,
      clientY: 100,
    })
    fireEvent.pointerMove(window, { clientX: 260, clientY: 180 })
    fireEvent.pointerUp(window)

    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[0].props.width).toBe(160)
    expect(nextRoot.children[0].props.height).toBe(80)
  })

  it('下拉框拖动时同时写回宽高', () => {
    const onChange = vi.fn()
    const root: LayoutNode = {
      id: 'root',
      type: 'flex',
      props: { direction: 'column', flex: 1, gap: 8 },
      children: [
        {
          id: 'select',
          type: 'select',
          props: { optionsSource: 'static', options: [] },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        onChange={onChange}
      />,
    )
    const selectEl = nodeEl(container, 'select')
    activateNode(selectEl)

    const handle = selectEl.querySelector('.lnp-node__resize-handle')
    expect(handle).not.toBeNull()

    fireEvent.pointerDown(handle as HTMLElement, {
      clientX: 100,
      clientY: 100,
    })
    fireEvent.pointerMove(window, { clientX: 200, clientY: 300 })
    fireEvent.pointerUp(window)

    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[0].props.width).toBe(100)
    expect(nextRoot.children[0].props.height).toBe(200)
  })

  it('按钮拖动时同时写回宽高', () => {
    const onChange = vi.fn()
    const root: LayoutNode = {
      id: 'root',
      type: 'flex',
      props: { direction: 'column', flex: 1, gap: 8 },
      children: [
        {
          id: 'button',
          type: 'button',
          props: { text: '按钮', buttonType: 'primary' },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        onChange={onChange}
      />,
    )
    const buttonEl = nodeEl(container, 'button')
    activateNode(buttonEl)

    const handle = buttonEl.querySelector('.lnp-node__resize-handle')
    expect(handle).not.toBeNull()

    fireEvent.pointerDown(handle as HTMLElement, {
      clientX: 100,
      clientY: 100,
    })
    fireEvent.pointerMove(window, { clientX: 250, clientY: 160 })
    fireEvent.pointerUp(window)

    const nextRoot = onChange.mock.lastCall?.[0] as LayoutNode
    expect(nextRoot.children[0].props.width).toBe(150)
    expect(nextRoot.children[0].props.height).toBe(60)
  })
})

describe('按钮组件', () => {
  it('通过添加菜单创建按钮组件', async () => {
    const { container } = renderPanel()
    const right = nodeEl(container, 'right')

    activateNode(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )
    fireEvent.click(await screen.findByText('按钮'))

    const button = container.querySelector('.ant-btn')
    expect(button).not.toBeNull()
    expect(button?.textContent).toBe('按钮')
  })

  it('点击调用多个接口，请求期间显示 loading', async () => {
    let resolveRequests: () => void = () => {}
    const pending = new Promise<void>((resolve) => {
      resolveRequests = resolve
    })
    const executor = vi.fn(async () => {
      await pending
      return { ok: true }
    })

    const root: LayoutNode = {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [{ key: 'title', value: '提交' }],
        apis: [
          { id: 'a', name: 'a', method: 'GET', url: '/api/a', params: [] },
          { id: 'b', name: 'b', method: 'POST', url: '/api/b', params: [] },
        ],
      },
      children: [
        {
          id: 'button',
          type: 'button',
          props: {
            text: '{{title}}',
            buttonType: 'primary',
            onClickApis: ['a', 'b'],
          },
          children: [],
        },
      ],
    }

    const { container } = render(
      <LayoutPanel
        defaultValue={root}
        storageKey={false}
        apiExecutor={executor}
      />,
    )
    const rootEl = nodeEl(container, 'root')
    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    const button = await within(dialog).findByRole('button', {
      name: '提交',
    })

    fireEvent.click(button)
    await waitFor(() => {
      expect(executor).toHaveBeenCalledTimes(2)
    })

    expect(button).toHaveClass('ant-btn-loading')

    resolveRequests()
    await waitFor(() => {
      expect(button).not.toHaveClass('ant-btn-loading')
    })
  })
})

describe('拖拽', () => {
  it('把节点拖入另一个容器', async () => {
    const onChange = vi.fn()
    const { container } = renderPanel({ onChange })
    const leftB = nodeEl(container, 'left-b')
    const right = nodeEl(container, 'right')

    activateNode(leftB)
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
    activateNode(right)
    fireEvent.click(
      within(toolbarOf(right)).getByLabelText('添加子节点'),
    )
    fireEvent.click(await screen.findByText('Flex 容器'))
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

describe('列表表格组件', () => {
  function createListTableRoot(): LayoutNode {
    return {
      id: 'root',
      type: 'root',
      props: {
        direction: 'column',
        gap: 8,
        params: [],
        variables: [
          {
            key: 'rows',
            value: JSON.stringify([
              { id: 1, name: '张三' },
              { id: 2, name: '李四' },
            ]),
          },
        ],
        apis: [
          {
            id: 'remove',
            name: 'remove',
            method: 'GET',
            url: '/api/remove/{{row.id}}',
            params: [],
          },
        ],
      },
      children: [
        {
          id: 'table',
          type: 'listTable',
          props: {
            dataVariable: 'rows',
            columns: [{ key: 'name', title: '姓名' }],
            operations: [
              { id: 'delete', text: '删除', apis: ['remove'] },
            ],
          },
          children: [],
        },
      ],
    }
  }

  it('根据变量渲染数据，并在预览中触发行操作接口', async () => {
    const executor = vi.fn(async () => ({ code: 0, msg: 'ok' }))
    const { container } = render(
      <LayoutPanel
        defaultValue={createListTableRoot()}
        storageKey={false}
        apiExecutor={executor}
      />,
    )

    // 编辑器中直接使用根变量渲染表格
    expect(screen.getByText('张三')).toBeInTheDocument()

    const rootEl = nodeEl(container, 'root')
    activateNode(rootEl)
    fireEvent.click(within(toolbarOf(rootEl)).getByLabelText('预览'))

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('张三')).toBeInTheDocument()

    fireEvent.click(within(dialog).getByRole('button', { name: '删除' }))

    await waitFor(() => {
      expect(executor).toHaveBeenCalledWith({
        method: 'GET',
        url: '/api/remove/1',
        params: undefined,
        data: undefined,
      })
    })
  })

  it('可开启复选框行选择', () => {
    const root = createListTableRoot()
    root.children[0].props = {
      ...root.children[0].props,
      selectionType: 'checkbox',
      selectionBinding: 'selectedIds',
    }

    const { container } = render(
      <LayoutPanel defaultValue={root} storageKey={false} />,
    )

    expect(
      container.querySelector('.ant-table-selection-column'),
    ).not.toBeNull()
    expect(container.querySelector('.ant-checkbox-input')).not.toBeNull()
  })

  it('可开启单选框行选择', () => {
    const root = createListTableRoot()
    root.children[0].props = {
      ...root.children[0].props,
      selectionType: 'radio',
      selectionBinding: 'selectedId',
    }

    const { container } = render(
      <LayoutPanel defaultValue={root} storageKey={false} />,
    )

    expect(
      container.querySelector('.ant-table-selection-column'),
    ).not.toBeNull()
    expect(container.querySelector('.ant-radio-input')).not.toBeNull()
  })
})
