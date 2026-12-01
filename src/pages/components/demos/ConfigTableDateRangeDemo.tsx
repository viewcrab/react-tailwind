import dayjs from 'dayjs'
import { useMemo, useState } from 'react'

import ListTable from '@shared/components/list-table'
import type { ExtendedColumnType } from '@shared/components/list-table'

import { ParamsPreview, TYPE_TEXT, initialRows } from './demoData'
import type { OrderRow } from './demoData'

/** 日期区间示例：开始 / 结束分别绑定两个参数 */
export default function ConfigTableDateRangeDemo() {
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
