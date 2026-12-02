import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ListTable from './ListTable'
import type { ExtendedColumnType } from './types'

interface Row {
  id: number
  name: string
  status: string
  amount?: number
}

const columns: ExtendedColumnType<Row>[] = [
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name',
    filter: { type: 'input', param: 'keyword', placeholder: '请输入名称' },
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    filter: {
      type: 'select',
      param: 'status',
      options: [
        { label: '启用', value: 'active' },
        { label: '停用', value: 'disabled' },
      ],
    },
  },
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    filter: {
      type: 'dateRange',
      param: ['startTime', 'endTime'],
    },
  },
]

const rows: Row[] = [{ id: 1, name: '张三', status: 'active' }]

describe('ListTable 表头筛选', () => {
  it('input 筛选写入对应参数', async () => {
    const user = userEvent.setup()
    const onParamsChange = vi.fn()

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        onParamsChange={onParamsChange}
      />,
    )

    await user.type(screen.getByPlaceholderText('请输入名称'), '张')

    expect(onParamsChange).toHaveBeenLastCalledWith(
      { keyword: '张' },
      { param: 'keyword', value: '张', params: { keyword: '张' } },
    )
  })

  it('select 筛选写入对应参数', async () => {
    const user = userEvent.setup()
    const onParamsChange = vi.fn()

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        onParamsChange={onParamsChange}
      />,
    )

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByTitle('启用'))

    expect(onParamsChange).toHaveBeenLastCalledWith(
      { status: 'active' },
      { param: 'status', value: 'active', params: { status: 'active' } },
    )
  })

  it('日期区间分别写入开始 / 结束参数', async () => {
    const user = userEvent.setup()
    const onParamsChange = vi.fn()

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        onParamsChange={onParamsChange}
      />,
    )

    const start = screen.getByPlaceholderText('开始日期')
    await user.click(start)
    await user.type(start, '2024-01-01')
    await user.keyboard('{Enter}')

    const end = screen.getByPlaceholderText('结束日期')
    await user.click(end)
    await user.type(end, '2024-01-31')
    await user.keyboard('{Enter}')

    expect(onParamsChange).toHaveBeenLastCalledWith(
      { startTime: '2024-01-01', endTime: '2024-01-31' },
      {
        param: ['startTime', 'endTime'],
        value: ['2024-01-01', '2024-01-31'],
        params: { startTime: '2024-01-01', endTime: '2024-01-31' },
      },
    )
  })

  it('受控 params 回显，清空输入时删除该参数', async () => {
    const user = userEvent.setup()
    const onParamsChange = vi.fn()

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        params={{ keyword: '张', startTime: '2024-01-01', endTime: '2024-01-31' }}
        onParamsChange={onParamsChange}
      />,
    )

    const input = screen.getByPlaceholderText('请输入名称')
    expect(input).toHaveValue('张')
    expect(screen.getByPlaceholderText('开始日期')).toHaveValue('2024-01-01')
    expect(screen.getByPlaceholderText('结束日期')).toHaveValue('2024-01-31')

    await user.clear(input)

    expect(onParamsChange).toHaveBeenLastCalledWith(
      { startTime: '2024-01-01', endTime: '2024-01-31' },
      {
        param: 'keyword',
        value: undefined,
        params: { startTime: '2024-01-01', endTime: '2024-01-31' },
      },
    )
  })
})

describe('ListTable 列设置', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  const headerTexts = () =>
    Array.from(document.querySelectorAll('.list-table__header-title')).map(
      (cell) => cell.textContent?.trim(),
    )

  it('禁用列、拖拽排序并支持重置', async () => {
    const user = userEvent.setup()

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        cacheId="settings-demo"
      />,
    )

    expect(headerTexts()).toEqual(['名称', '状态', '创建时间'])

    await user.click(screen.getByLabelText('列设置'))
    expect(screen.getByText('列设置')).toBeInTheDocument()

    // 关闭「状态」列开关即禁用该列
    await user.click(screen.getByRole('switch', { name: '列开关 status' }))
    expect(headerTexts()).toEqual(['名称', '创建时间'])
    expect(
      JSON.parse(
        window.localStorage.getItem('settings-demohide') ?? '[]',
      ),
    ).toEqual(['status'])

    // 再次打开恢复显示
    await user.click(screen.getByRole('switch', { name: '列开关 status' }))
    expect(headerTexts()).toEqual(['名称', '状态', '创建时间'])

    // 拖拽「名称」到「创建时间」的位置
    const items = document.querySelectorAll('.list-table__settings-item')
    expect(items).toHaveLength(3)
    fireEvent.dragStart(items[0]!)
    fireEvent.dragOver(items[2]!)
    fireEvent.drop(items[2]!)

    await waitFor(() => {
      expect(headerTexts()).toEqual(['状态', '创建时间', '名称'])
    })
    expect(
      JSON.parse(
        window.localStorage.getItem('settings-demosort') ?? '[]',
      ),
    ).toEqual(['status', 'createdAt', 'name'])

    // 重置列排序与禁用状态
    // antd 会在两个汉字的按钮文案中间插入空格（重 置）
    await user.click(screen.getByRole('button', { name: /重\s*置/ }))

    await waitFor(() => {
      expect(headerTexts()).toEqual(['名称', '状态', '创建时间'])
    })
    expect(window.localStorage.getItem('settings-demosort')).toBeNull()
    expect(window.localStorage.getItem('settings-demohide')).toBeNull()
  })

  it('没有 cacheId 时不展示列设置入口', () => {
    render(<ListTable<Row> columns={columns} dataSource={rows} />)

    expect(screen.queryByLabelText('列设置')).not.toBeInTheDocument()
  })

  it('cannotHide 列始终显示，且开关不可操作', async () => {
    window.localStorage.setItem(
      'lock-demohide',
      JSON.stringify(['name']),
    )
    const user = userEvent.setup()

    render(
      <ListTable<Row>
        columns={columns.map((column) =>
          column.key === 'name' ? { ...column, cannotHide: true } : column,
        )}
        dataSource={rows}
        cacheId="lock-demo"
      />,
    )

    // 缓存里禁用了 name，但 cannotHide 列强制显示
    expect(headerTexts()).toEqual(['名称', '状态', '创建时间'])

    await user.click(screen.getByLabelText('列设置'))
    expect(screen.getByText('必显')).toBeInTheDocument()
    expect(
      screen.getByRole('switch', { name: '列开关 name' }),
    ).toBeDisabled()
  })

  it('禁用列必须至少保留一列', async () => {
    const user = userEvent.setup()
    const twoColumns: ExtendedColumnType<Row>[] = [
      columns[0]!,
      { title: '金额', dataIndex: 'amount', key: 'amount' },
    ]

    render(
      <ListTable<Row>
        columns={twoColumns}
        dataSource={rows}
        cacheId="last-column-demo"
      />,
    )

    await user.click(screen.getByLabelText('列设置'))

    // 两列时可以先禁用一列
    await user.click(screen.getByRole('switch', { name: '列开关 amount' }))
    expect(headerTexts()).toEqual(['名称'])

    // 只剩一列时，该列开关被禁用，无法全部关闭
    expect(
      screen.getByRole('switch', { name: '列开关 name' }),
    ).toBeDisabled()
  })

  it('旧缓存没有新增列时，新列默认显示并追加在末尾', () => {
    window.localStorage.setItem(
      'merge-demosort',
      JSON.stringify(['status', 'name']),
    )
    window.localStorage.setItem(
      'merge-demohide',
      JSON.stringify(['status']),
    )

    render(
      <ListTable<Row>
        columns={columns}
        dataSource={rows}
        cacheId="merge-demo"
      />,
    )

    // status 在缓存里被禁用；createdAt 不在旧缓存中，默认显示并排在末尾
    expect(headerTexts()).toEqual(['名称', '创建时间'])
  })
})

describe('ListTable 点击选中统计', () => {
  const summaryColumns: ExtendedColumnType<Row>[] = [
    { title: '名称', dataIndex: 'name', key: 'name' },
    { title: '金额', dataIndex: 'amount', key: 'amount' },
  ]

  const summaryRows: Row[] = [
    { id: 1, name: 'A', status: '', amount: 10 },
    { id: 2, name: 'B', status: '', amount: 20 },
    { id: 3, name: 'C', status: '', amount: 30 },
  ]

  it('selectable 开关可用，列配置 selectable: false 不参与选中', () => {
    const { container } = render(
      <ListTable<Row>
        columns={[
          { title: '编号', dataIndex: 'id', key: 'id', selectable: false },
          { title: '金额', dataIndex: 'amount', key: 'amount' },
        ]}
        dataSource={summaryRows}
        selectable
      />,
    )

    // 只有金额列被标记，编号列 selectable: false 不参与
    expect(container.querySelectorAll('td[data-list-value]')).toHaveLength(3)

    const cells = container.querySelectorAll<HTMLTableCellElement>(
      'td[data-list-value]',
    )
    fireEvent.click(cells[0]!)
    expect(document.querySelector('.list-table__summary')).toHaveTextContent(
      /已选\s*1\s*项/,
    )
  })

  it('点击数值单元格切换选中状态并展示统计结果', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
        selectionSummary
      />,
    )

    const cells = container.querySelectorAll<HTMLTableCellElement>(
      'td[data-list-value]',
    )
    expect(cells).toHaveLength(3)

    fireEvent.click(cells[0]!)
    fireEvent.click(cells[1]!)
    fireEvent.click(cells[2]!)

    let summary = document.querySelector('.list-table__summary')
    expect(summary).toHaveTextContent(/已选\s*3\s*项/)
    expect(summary).toHaveTextContent(/平均值\s*20/)
    expect(summary).toHaveTextContent(/总计\s*60/)
    expect(summary).toHaveTextContent(/最大值\s*30/)
    expect(summary).toHaveTextContent(/最小值\s*10/)
    expect(cells[0]).toHaveClass('list-table__cell--selected')

    // 再次点击取消选中
    fireEvent.click(cells[1]!)
    summary = document.querySelector('.list-table__summary')
    expect(summary).toHaveTextContent(/已选\s*2\s*项/)
    expect(summary).toHaveTextContent(/总计\s*40/)
    expect(cells[1]).not.toHaveClass('list-table__cell--selected')

    // 清除统计
    fireEvent.click(screen.getByLabelText('清除统计'))
    expect(document.querySelector('.list-table__summary')).toBeNull()
    expect(cells[0]).not.toHaveClass('list-table__cell--selected')
  })

  it('拖动框选数值单元格后展示统计结果', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
        selectionSummary
      />,
    )

    const cells = container.querySelectorAll<HTMLTableCellElement>(
      'td[data-list-value]',
    )
    expect(cells).toHaveLength(3)

    fireEvent.mouseDown(cells[0]!)
    fireEvent.mouseOver(cells[2]!)
    fireEvent.mouseUp(window)

    const summary = document.querySelector('.list-table__summary')
    expect(summary).toHaveTextContent(/已选\s*3\s*项/)
    expect(summary).toHaveTextContent(/平均值\s*20/)
    expect(summary).toHaveTextContent(/总计\s*60/)
    expect(summary).toHaveTextContent(/最大值\s*30/)
    expect(summary).toHaveTextContent(/最小值\s*10/)
    expect(cells[0]).toHaveClass('list-table__cell--selected')
    expect(cells[2]).toHaveClass('list-table__cell--selected')
  })

  it('点击选中单元格 / 统计条以外区域会清空选择', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
        selectionSummary
      />,
    )

    const cells = container.querySelectorAll<HTMLTableCellElement>(
      'td[data-list-value]',
    )

    // 选中一个单元格后，点击统计条保留选择
    fireEvent.click(cells[0]!)
    expect(document.querySelector('.list-table__summary')).not.toBeNull()
    fireEvent.click(document.querySelector('.list-table__summary')!)
    expect(document.querySelector('.list-table__summary')).not.toBeNull()

    // 点击非数值单元格（名称列）清空选择
    fireEvent.click(screen.getByText('A'))
    expect(document.querySelector('.list-table__summary')).toBeNull()
    expect(cells[0]).not.toHaveClass('list-table__cell--selected')

    // 再次选中后点击页面空白处清空选择
    fireEvent.click(cells[1]!)
    expect(document.querySelector('.list-table__summary')).not.toBeNull()
    fireEvent.click(document.body)
    expect(document.querySelector('.list-table__summary')).toBeNull()
    expect(cells[1]).not.toHaveClass('list-table__cell--selected')
  })

  it('双击单元格切换为普通可选状态，点击其它可选单元格恢复', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
        selectionSummary
      />,
    )

    const cells = container.querySelectorAll<HTMLTableCellElement>(
      'td[data-list-value]',
    )

    fireEvent.click(cells[0]!)
    expect(cells[0]).toHaveClass('list-table__cell--selected')

    // 双击后取消选中，变成普通文本可选，并聚焦单元格
    fireEvent.doubleClick(cells[0]!)
    expect(cells[0]).not.toHaveClass('list-table__cell--selected')
    expect(cells[0]).toHaveClass('list-table__cell--normal')
    expect(cells[0]).toHaveFocus()
    expect(window.getSelection()?.toString()).toBe('10')

    // 点击该单元格本身保持普通可选，不参与统计
    fireEvent.click(cells[0]!)
    expect(cells[0]).toHaveClass('list-table__cell--normal')
    expect(document.querySelector('.list-table__summary')).toBeNull()

    // 点击其它可选单元格恢复统计选中
    fireEvent.click(cells[1]!)
    expect(cells[0]).not.toHaveClass('list-table__cell--normal')
    expect(cells[1]).toHaveClass('list-table__cell--selected')
  })

  it('双击文本单元格也能选中文字，且不产生统计选中', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
        selectionSummary
      />,
    )

    const nameCell = screen.getByText('A')
    fireEvent.doubleClick(nameCell)

    expect(window.getSelection()?.toString()).toBe('A')
    expect(
      container.querySelectorAll('.list-table__cell--selected'),
    ).toHaveLength(0)
  })

  it('未开启 selectionSummary 时不标记数值单元格', () => {
    const { container } = render(
      <ListTable<Row>
        columns={summaryColumns}
        dataSource={summaryRows}
      />,
    )

    expect(
      container.querySelectorAll('td[data-list-value]'),
    ).toHaveLength(0)
  })
})
