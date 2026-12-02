import ListTable from '@shared/components/list-table'
import type { ExtendedColumnType } from '@shared/components/list-table'

import { TYPE_TEXT, initialRows } from './demoData'
import type { OrderRow } from './demoData'

/** 点击 / 拖动选中统计：点击或拖动数量 / 金额单元格查看统计结果 */
export default function ConfigTableSelectionDemo() {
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
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 120,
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
      <div className="component-demo__table component-demo__table--tall">
        <ListTable<OrderRow>
          columns={columns}
          dataSource={initialRows}
          rowKey="id"
          // 开启后点击或拖动数值单元格即可选中并统计
          selectionSummary
        />
      </div>
      <p className="component-demo__hint">
        点击或拖动「数量」或「金额」列的数值单元格选中 / 取消，点击其它区域清空选中，底部实时显示平均值、总计、最大值、最小值。
      </p>
    </div>
  )
}
