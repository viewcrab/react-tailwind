import { App, Tag } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'

import ListTable from '@shared/components/list-table'
import type {
  ExtendedColumnType,
  Operation,
} from '@shared/components/list-table'

interface OrderRow {
  id: number
  orderNo: string
  status: 'wait' | 'done'
  type: 'purchase' | 'sale'
  amount: number
  createdAt: string
}

const initialRows: OrderRow[] = [
  {
    id: 1,
    orderNo: 'PO-20240101',
    status: 'wait',
    type: 'purchase',
    amount: 1280,
    createdAt: '2024-01-05',
  },
  {
    id: 2,
    orderNo: 'PO-20240102',
    status: 'done',
    type: 'sale',
    amount: 4600,
    createdAt: '2024-01-12',
  },
  {
    id: 3,
    orderNo: 'PO-20240103',
    status: 'wait',
    type: 'purchase',
    amount: 980,
    createdAt: '2024-01-18',
  },
  {
    id: 4,
    orderNo: 'PO-20240104',
    status: 'done',
    type: 'sale',
    amount: 3200,
    createdAt: '2024-01-25',
  },
  {
    id: 5,
    orderNo: 'PO-20240201',
    status: 'wait',
    type: 'purchase',
    amount: 5600,
    createdAt: '2024-02-03',
  },
]

const STATUS_META: Record<
  OrderRow['status'],
  { text: string; color: string }
> = {
  wait: { text: '待处理', color: 'orange' },
  done: { text: '已完成', color: 'green' },
}

const TYPE_TEXT: Record<OrderRow['type'], string> = {
  purchase: '采购',
  sale: '销售',
}

function ParamsPreview({ params }: { params: Record<string, unknown> }) {
  return (
    <pre className="code-block component-demo__params">
      {`当前 params：\n${JSON.stringify(params, null, 2)}`}
    </pre>
  )
}

/** 基础示例：input / select 表头筛选 + 操作列 */
export function ConfigTableBasicDemo() {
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
          // 开启 Excel 式鼠标框选：按住单元格拖动即可选中区域，
          // 右下角浮层显示选中区域的合计 / 最大值 / 最小值
          selectable
          params={params}
          onParamsChange={(next) => {
            setParams(next)
          }}
          operation={operation}
          operationWidth={120}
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

/** 日期区间示例：开始 / 结束分别绑定两个参数 */
export function ConfigTableDateRangeDemo() {
  const [params, setParams] = useState<Record<string, unknown>>({
    startTime: '2024-01-01',
    endTime: '2024-01-31',
  })

  const dataSource = useMemo(() => {
    const start =
      typeof params.startTime === 'string'
        ? dayjs(params.startTime)
        : undefined
    const end =
      typeof params.endTime === 'string' ? dayjs(params.endTime) : undefined

    return initialRows.filter((row) => {
      const day = dayjs(row.createdAt)
      if (start?.isValid() && day.isBefore(start, 'day')) {
        return false
      }
      if (end?.isValid() && day.isAfter(end, 'day')) {
        return false
      }
      return true
    })
  }, [params])

  const columns: ExtendedColumnType<OrderRow>[] = [
    {
      title: '单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 170,
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (value: OrderRow['type']) => TYPE_TEXT[value],
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 280,
      filter: {
        type: 'dateRange',
        param: ['startTime', 'endTime'],
        format: 'YYYY-MM-DD',
      },
    },
    {
      title: '金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 140,
      render: (value: number) => `¥ ${value.toLocaleString('zh-CN')}`,
    },
  ]

  return (
    <div className="component-demo">
      <div className="component-demo__table">
        <ListTable<OrderRow>
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          cacheId="config-table-range-demo"
          params={params}
          onParamsChange={(next) => {
            setParams(next)
          }}
        />
      </div>
      <ParamsPreview params={params} />
    </div>
  )
}
