import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import ListTable from './ListTable'
import type { ExtendedColumnType } from './types'

interface Row {
  id: number
  name: string
  status: string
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
