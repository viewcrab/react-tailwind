import { App, Tag } from 'antd'
import { useMemo, useState } from 'react'

import ListTable from '@shared/components/list-table'
import type {
  ExtendedColumnType,
  Operation,
} from '@shared/components/list-table'

import {
  ParamsPreview,
  STATUS_META,
  TYPE_TEXT,
  initialRows,
} from './demoData'
import type { OrderRow } from './demoData'

/** 基础示例：input / select 表头筛选 + 操作列 + 列设置 */
export default function ConfigTableBasicDemo() {
  const { message } = App.useApp()
  const [rows, setRows] = useState<OrderRow[]>(initialRows)
  const [params, setParams] = useState<Record<string, unknown>>({})

  const dataSource = useMemo(() => {
    const keyword =
      typeof params.keyword === 'string' ? params.keyword.trim() : ''
    const status = typeof params.status === 'string' ? params.status : ''

    return rows.filter((row) => {
      if (keyword && !row.orderNo.includes(keyword)) {
        return false
      }
      if (status && row.status !== status) {
        return false
      }
      return true
    })
  }, [rows, params])

  const columns: ExtendedColumnType<OrderRow>[] = [
    {
      title: '单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 170,
      // 必显列：列设置里不能被禁用
      cannotHide: true,
      filter: { type: 'input', param: 'keyword', placeholder: '单号关键字' },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      filter: {
        type: 'select',
        param: 'status',
        options: [
          { label: '待处理', value: 'wait' },
          { label: '已完成', value: 'done' },
        ],
      },
      render: (value: OrderRow['status']) => {
        const meta = STATUS_META[value]
        return <Tag color={meta.color}>{meta.text}</Tag>
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (value: OrderRow['type']) => TYPE_TEXT[value],
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      render: (value: number) => `¥ ${value.toLocaleString('zh-CN')}`,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 140,
    },
  ]

  const operation: Operation<OrderRow>[] = [
    { id: 'edit', text: '编辑' },
    {
      id: 'delete',
      text: '删除',
      color: 'danger',
      confirm: {
        title: '确认删除该订单？',
        description: '删除后不可恢复',
      },
    },
  ]

  return (
    <div className="component-demo">
      <div className="component-demo__table">
        <ListTable<OrderRow>
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          // 传 cacheId 后，鼠标移到表格右上角可打开列设置
          cacheId="config-table-basic-demo"
          params={params}
          onParamsChange={(next) => {
            setParams(next)
          }}
          operation={operation}
          operationWidth={120}
          // 点击或拖动「金额」列等数值单元格可查看平均值 / 总计 / 最大值 / 最小值
          selectionSummary
          onOperation={(id, row) => {
            if (id === 'delete') {
              setRows((prev) => prev.filter((item) => item.id !== row.id))
              message.success(`已删除 ${row.orderNo}`)
              return
            }
            message.info(`编辑 ${row.orderNo}`)
          }}
        />
      </div>
      <ParamsPreview params={params} />
    </div>
  )
}
