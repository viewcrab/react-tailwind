/** 组件示例共用的演示数据 */

export interface OrderRow {
  id: number
  orderNo: string
  status: 'wait' | 'done'
  type: 'purchase' | 'sale'
  quantity: number
  amount: number
  createdAt: string
}

export const initialRows: OrderRow[] = [
  {
    id: 1,
    orderNo: 'PO-20240101',
    status: 'wait',
    type: 'purchase',
    amount: 1280,
    quantity: 10,
    createdAt: '2024-01-05',
  },
  {
    id: 2,
    orderNo: 'PO-20240102',
    status: 'done',
    type: 'sale',
    amount: 4600,
    quantity: 5,
    createdAt: '2024-01-12',
  },
  {
    id: 3,
    orderNo: 'PO-20240103',
    status: 'wait',
    type: 'purchase',
    amount: 980,
    quantity: 8,
    createdAt: '2024-01-18',
  },
  {
    id: 4,
    orderNo: 'PO-20240104',
    status: 'done',
    type: 'sale',
    amount: 3200,
    quantity: 12,
    createdAt: '2024-01-25',
  },
  {
    id: 5,
    orderNo: 'PO-20240201',
    status: 'wait',
    type: 'purchase',
    amount: 5600,
    quantity: 20,
    createdAt: '2024-02-03',
  },
]

export const STATUS_META: Record<
  OrderRow['status'],
  { text: string; color: string }
> = {
  wait: { text: '待处理', color: 'orange' },
  done: { text: '已完成', color: 'green' },
}

export const TYPE_TEXT: Record<OrderRow['type'], string> = {
  purchase: '采购',
  sale: '销售',
}

/** 实时展示当前筛选参数 */
export function ParamsPreview({
  params,
}: {
  params: Record<string, unknown>
}) {
  return (
    <pre className="code-block component-demo__params">
      {`当前 params：\n${JSON.stringify(params, null, 2)}`}
    </pre>
  )
}
