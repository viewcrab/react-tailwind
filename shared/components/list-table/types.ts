import type { TableColumnType } from 'antd'
import type { ExpandableConfig, TableRowSelection } from 'antd/es/table/interface'
import type { ReactNode } from 'react'

/** 表头筛选控件类型 */
export type ListTableFilterType =
  | 'input'
  | 'select'
  | 'date'
  | 'dateTime'
  | 'dateRange'
  | 'dateTimeRange'

/** select 筛选的选项 */
export interface ListTableFilterOption {
  label: ReactNode
  value: string | number
}

/** 表头筛选值：文本 / 数字；范围控件为 [开始, 结束] 字符串数组 */
export type ListTableFilterValue = string | number | readonly string[] | undefined

/** 表头筛选控件配置 */
export interface ListTableFilter {
  /** 控件类型 */
  type: ListTableFilterType
  /**
   * 绑定的参数名：
   * - 普通控件：字符串，值写入 `params[param]`
   * - 范围控件：字符串时写入 `params[param] = [开始, 结束]`；
   *   传 `[开始参数名, 结束参数名]` 时分别写入两个字段
   */
  param: string | [string, string]
  /** select 的选项 */
  options?: ListTableFilterOption[]
  /** 占位文案；范围控件使用 rangePlaceholder */
  placeholder?: string
  /** 范围控件的开始 / 结束占位文案 */
  rangePlaceholder?: [string, string]
  /** 是否可清空，默认 true */
  allowClear?: boolean
  /**
   * 日期值格式：
   * date / dateRange 默认 `YYYY-MM-DD`，
   * dateTime / dateTimeRange 默认 `YYYY-MM-DD HH:mm:ss`
   */
  format?: string
  /** 控件宽度，默认铺满表头单元格 */
  width?: number | string
}

/** 筛选参数变化详情 */
export interface ListTableParamsChange {
  /** 本次变化的参数名；范围控件绑定两个字段时传双方参数名 */
  param: string | [string, string]
  /** 本次变化后的值；范围控件为 [开始, 结束] 字符串数组 */
  value: ListTableFilterValue
  /** 变化后的完整参数对象 */
  params: Record<string, unknown>
}

/** 兼容 antd 列定义，并要求提供稳定的 key（排序 / 隐藏依赖 key） */
export type ExtendedColumnType<T> = Omit<TableColumnType<T>, 'key'> & {
  key: string | number
  /** 在表头渲染筛选控件，并绑定到 params */
  filter?: ListTableFilter
  /** 该列不能被禁用隐藏，始终显示；列设置里开关不可操作 */
  cannotHide?: boolean
  /**
   * 是否参与鼠标拖拽框选（表格开启 `selectable` 后生效）。
   * 设为 `false` 时该列不能被拖拽选中，也不计入统计。
   */
  selectable?: boolean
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
  /**
   * 列排序 / 禁用配置的 localStorage key 前缀。
   * 未传时不展示列设置入口，也不能调整列。
   */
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
  /**
   * 是否开启 Excel 式鼠标框选：
   * 按住鼠标在单元格上拖动即可选中矩形区域，
   * 右下角浮层实时显示选中区域的合计 / 最大值 / 最小值。
   * 单列可通过列配置 `selectable: false` 退出参与。
   */
  selectable?: boolean
  /** 当前用户的权限码，用于过滤 operation.permission */
  permissions?: string[]
  /** 表头筛选绑定的参数对象（受控）；不传组件内部维护 */
  params?: Record<string, unknown>
  /** 非受控时的初始参数 */
  defaultParams?: Record<string, unknown>
  /** 表头筛选参数变化回调 */
  onParamsChange?: (
    params: Record<string, unknown>,
    detail: ListTableParamsChange,
  ) => void
  /**
   * 开启点击 / 拖动选中统计：点击或拖动数值单元格选中，
   * 松开后显示已选数量、平均值、总计、最大值、最小值。
   */
  selectionSummary?: boolean
}
