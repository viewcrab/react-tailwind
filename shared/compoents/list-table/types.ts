import type { TableColumnType } from 'antd'
import type { ExpandableConfig, TableRowSelection } from 'antd/es/table/interface'

/** 兼容 antd 列定义，并要求提供稳定的 key（排序 / 隐藏依赖 key） */
export type ExtendedColumnType<T> = Omit<TableColumnType<T>, 'key'> & {
  key: string | number
}

export interface ConfirmDo {
  title: string
  description: string
  /** 确认按钮文案，缺省为「确认」 */
  okText?: string
  /** 取消按钮文案，缺省为「取消」 */
  cancelText?: string
}

export type OperationColor =
  | 'default'
  | 'primary'
  | 'danger'
  | 'blue'
  | 'purple'
  | 'cyan'
  | 'green'
  | 'magenta'
  | 'pink'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'volcano'
  | 'geekblue'
  | 'lime'
  | 'gold'

export interface Operation<T> {
  text: string
  id: string
  color?: OperationColor
  disabled?: (row: T) => boolean
  visible?: (row: T) => boolean
  /** 权限码，无权限时该操作隐藏 */
  permission?: string | string[]
  /** 多码匹配模式：any 任一命中放行（默认），all 全部命中放行 */
  permissionMode?: 'any' | 'all'
  confirm?: ConfirmDo
}

export interface ListTableProps<T> {
  columns: ExtendedColumnType<T>[]
  dataSource: T[]
  /** 尺寸变化回调：可用行数 / 可用高度 / 表头高度 */
  onHeight?: (sum: number, allHeight: number, headerHeight: number) => void
  /** 列排序 / 隐藏配置的 localStorage key 前缀 */
  cacheId?: string
  operation?: Operation<T>[]
  onOperation?: (id: string, row: T, index: number) => void
  /** 操作列宽度，支持数字（px）或 CSS 宽度字符串（如 '15%'） */
  operationWidth?: number | string
  expandable?: ExpandableConfig<T>
  onRow?: (row: T, index: number) => void
  rowHeight?: number
  rowSelection?: TableRowSelection<T>
  rowKey?: string
  /** 是否启用虚拟滚动 */
  virtual?: boolean
  /** 当前用户的权限码，用于过滤 operation.permission */
  permissions?: string[]
}
