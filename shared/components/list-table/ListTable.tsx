import {
  Button,
  DatePicker,
  Input,
  Popconfirm,
  Popover,
  Select,
  Switch,
  Table,
} from 'antd'
import dayjs from 'dayjs'
import {
  Children,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { Dayjs } from 'dayjs'
import type { TableColumnsType } from 'antd'
import type {
  HTMLAttributes,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react'

import './list-table.css'
import type {
  ExtendedColumnType,
  ListTableFilter,
  ListTableFilterValue,
  ListTableProps,
  Operation,
} from './types'

/** 根据 operation 的 permission + 当前权限码判断是否展示该操作 */
function hasOperationPermission<T>(
  item: Operation<T>,
  permissions: string[],
): boolean {
  if (!item.permission) {
    return true
  }
  const codes = Array.isArray(item.permission)
    ? item.permission
    : [item.permission]

  if (item.permissionMode === 'all') {
    return codes.every((code) => permissions.includes(code))
  }
  return codes.some((code) => permissions.includes(code))
}

/** 持久化列排序 / 隐藏配置，空数组时移除缓存 */
function writeCachedKeys(key: string | undefined, values: string[]) {
  if (!key || typeof window === 'undefined') {
    return
  }
  try {
    if (values.length === 0) {
      window.localStorage.removeItem(key)
      return
    }
    window.localStorage.setItem(key, JSON.stringify(values))
  } catch {
    // 忽略隐私模式 / 存储配额等异常
  }
}

/** 读取本地缓存的列排序 / 隐藏配置 */
function readCachedKeys(key: string | undefined): string[] {
  if (!key || typeof window === 'undefined') {
    return []
  }
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) {
      return []
    }
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

/** 按 sortArr 的顺序重排列，未出现在数组里的列保持原顺序排在后面 */
function sortColumns<T>(
  columns: ExtendedColumnType<T>[],
  sortArr: string[],
): ExtendedColumnType<T>[] {
  if (sortArr.length === 0) {
    return columns
  }

  const keyToIndex: Record<string, number> = {}
  sortArr.forEach((key, index) => {
    keyToIndex[key] = index
  })

  return [...columns].sort((a, b) => {
    const aIndex = keyToIndex[String(a.key)]
    const bIndex = keyToIndex[String(b.key)]
    if (aIndex !== undefined && bIndex !== undefined) {
      return aIndex - bIndex
    }
    if (aIndex !== undefined) {
      return -1
    }
    if (bIndex !== undefined) {
      return 1
    }
    return 0
  })
}

/** 选中数值单元格时的高亮 class */
const SELECTED_CELL_CLASS = 'list-table__cell--selected'
/** 双击后切换成普通文本可选状态的 class */
const NORMAL_CELL_CLASS = 'list-table__cell--normal'

interface CellSummary {
  count: number
  sum: number
  avg: number
  max: number
  min: number
}

/** 生成单元格唯一标识：行主键值|列 key */
function toCellKey(rowKeyValue: unknown, columnKey: unknown): string {
  return `${String(rowKeyValue)}|${String(columnKey)}`
}

/** 把单元格原始值转换成可统计的数字 */
function toNumericValue(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : undefined
  }
  return undefined
}

/** 按 dataIndex（支持数组路径）读取行数据 */
function readColumnValue(record: unknown, dataIndex: unknown): unknown {
  if (typeof dataIndex === 'string' || typeof dataIndex === 'number') {
    return record !== null && typeof record === 'object'
      ? (record as Record<string, unknown>)[String(dataIndex)]
      : undefined
  }
  if (Array.isArray(dataIndex)) {
    let current: unknown = record
    for (const key of dataIndex) {
      if (current === null || typeof current !== 'object') {
        return undefined
      }
      current = (current as Record<string, unknown>)[String(key)]
    }
    return current
  }
  return undefined
}

function computeCellSummary(values: number[]): CellSummary | null {
  if (values.length === 0) {
    return null
  }
  let sum = 0
  let max = -Infinity
  let min = Infinity
  values.forEach((value) => {
    sum += value
    if (value > max) {
      max = value
    }
    if (value < min) {
      min = value
    }
  })
  return { count: values.length, sum, avg: sum / values.length, max, min }
}

function formatSummaryValue(value: number): string {
  return value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

const DEFAULT_ROW_HEIGHT = 39
const MIN_TABLE_HEIGHT = 100
const DEFAULT_DATE_FORMAT = 'YYYY-MM-DD'
const DEFAULT_DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'

function isRangeType(type: ListTableFilter['type']): boolean {
  return type === 'dateRange' || type === 'dateTimeRange'
}

/** 把参数值安全转换成 dayjs，非法值返回 undefined */
function toDayjs(value: unknown): Dayjs | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined
  }
  const parsed = dayjs(value as string | number | Date | Dayjs)
  return parsed.isValid() ? parsed : undefined
}

interface FilterControlProps {
  filter: ListTableFilter
  /** 普通控件为单个值；范围控件为 [开始, 结束] */
  value: unknown
  onChange: (value: ListTableFilterValue) => void
}

/** 表头筛选控件：按 filter.type 渲染 input / select / 日期选择器 */
function FilterControl({ filter, value, onChange }: FilterControlProps) {
  const width = filter.width ?? '100%'
  const allowClear = filter.allowClear ?? true
  const placeholder = filter.placeholder ?? ''

  if (filter.type === 'input') {
    return (
      <Input
        allowClear={allowClear}
        placeholder={placeholder || '请输入'}
        value={
          value === null || value === undefined ? '' : String(value)
        }
        style={{ width }}
        onChange={(event) => {
          const text = event.target.value
          onChange(text === '' ? undefined : text)
        }}
      />
    )
  }

  if (filter.type === 'select') {
    return (
      <Select<string | number>
        allowClear={allowClear}
        placeholder={placeholder || '请选择'}
        value={
          typeof value === 'string' || typeof value === 'number'
            ? value
            : undefined
        }
        options={filter.options ?? []}
        style={{ width }}
        onChange={(next) => {
          onChange(next)
        }}
      />
    )
  }

  if (isRangeType(filter.type)) {
    const format =
      filter.format ??
      (filter.type === 'dateTimeRange'
        ? DEFAULT_DATE_TIME_FORMAT
        : DEFAULT_DATE_FORMAT)
    const values = Array.isArray(value) ? value : []
    const start = toDayjs(values[0])
    const end = toDayjs(values[1])

    return (
      <DatePicker.RangePicker
        allowClear={allowClear}
        showTime={filter.type === 'dateTimeRange' ? { format } : undefined}
        format={format}
        placeholder={
          filter.rangePlaceholder ??
          (filter.type === 'dateTimeRange'
            ? ['开始时间', '结束时间']
            : ['开始日期', '结束日期'])
        }
        value={start || end ? [start ?? null, end ?? null] : null}
        style={{ width }}
        onChange={(dates) => {
          const first = dates?.[0]
          const second = dates?.[1]
          if (!first || !second) {
            onChange(undefined)
            return
          }
          onChange([first.format(format), second.format(format)])
        }}
      />
    )
  }

  const format =
    filter.format ??
    (filter.type === 'dateTime'
      ? DEFAULT_DATE_TIME_FORMAT
      : DEFAULT_DATE_FORMAT)

  return (
    <DatePicker
      allowClear={allowClear}
      showTime={filter.type === 'dateTime' ? { format } : undefined}
      format={format}
      placeholder={
        placeholder ||
        (filter.type === 'dateTime' ? '请选择时间' : '请选择日期')
      }
      value={toDayjs(value)}
      style={{ width }}
      onChange={(date) => {
        onChange(date ? date.format(format) : undefined)
      }}
    />
  )
}

interface FilterHeaderCellProps
  extends ThHTMLAttributes<HTMLTableCellElement> {
  /** 由列的 onHeaderCell 注入；存在时在标题下方渲染筛选控件 */
  headerFilter?: ReactNode
}

/**
 * 自定义表头单元格：把筛选控件渲染在标题下方。
 * 不直接用 column.title，避免 rc-table 测量行把控件再渲染一遍。
 */
function FilterHeaderCell({
  headerFilter,
  children,
  ...rest
}: FilterHeaderCellProps) {
  if (!headerFilter) {
    return <th {...rest}>{children}</th>
  }

  const hasTitle = Children.toArray(children).length > 0

  return (
    <th {...rest}>
      <div className="list-table__header">
        {hasTitle ? (
          <div className="list-table__header-title">{children}</div>
        ) : null}
        <div
          className="list-table__header-filter"
          onClick={(event) => {
            // 避免点击筛选控件时触发列排序
            event.stopPropagation()
          }}
        >
          {headerFilter}
        </div>
      </div>
    </th>
  )
}

/** 表头单元格组件，透传给 antd Table 的 components.header.cell */
const TABLE_COMPONENTS = {
  header: { cell: FilterHeaderCell },
}

function SettingIcon() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="64 64 896 896"
      fill="currentColor"
    >
      <path d="M924.8 625.7l-65.5-56c3.1-19 4.7-38.4 4.7-57.8s-1.6-38.8-4.7-57.8l65.5-56a32.03 32.03 0 009.3-35.2l-.9-2.6a443.74 443.74 0 00-79.7-137.9l-1.8-2.1a32.12 32.12 0 00-35.1-9.5l-81.3 28.9c-30-24.6-63.5-44-99.7-57.6l-15.7-85a32.05 32.05 0 00-25.8-25.7l-2.7-.5c-52.1-9.4-106.9-9.4-159 0l-2.7.5a32.05 32.05 0 00-25.8 25.7l-15.8 85.4a351.86 351.86 0 00-99 57.4l-81.9-29.1a32 32 0 00-35.1 9.5l-1.8 2.1a446.02 446.02 0 00-79.7 137.9l-.9 2.6c-4.5 12.5-.8 26.5 9.3 35.2l66.3 56.6c-3.1 18.8-4.6 38-4.6 57.1 0 19.2 1.5 38.4 4.6 57.1L99 625.5a32.03 32.03 0 00-9.3 35.2l.9 2.6c18.1 50.4 44.9 96.9 79.7 137.9l1.8 2.1a32.12 32.12 0 0035.1 9.5l81.9-29.1c29.8 24.5 63.1 43.9 99 57.4l15.8 85.4a32.05 32.05 0 0025.8 25.7l2.7.5a449.4 449.4 0 00159 0l2.7-.5a32.05 32.05 0 0025.8-25.7l15.7-85a350 350 0 0099.7-57.6l81.3 28.9a32 32 0 0035.1-9.5l1.8-2.1c34.8-41.1 61.6-87.5 79.7-137.9l.9-2.6c4.5-12.3.8-26.3-9.3-35zM788.3 465.9c2.5 15.1 3.8 30.6 3.8 46.1s-1.3 31-3.8 46.1l-6.6 40.1 74.7 63.9a370.03 370.03 0 01-42.6 73.6L721 702.8l-31.4 25.8c-23.9 19.6-50.5 35-79.3 45.8l-38.1 14.3-17.9 97a377.5 377.5 0 01-85 0l-17.9-97.2-37.8-14.5c-28.5-10.8-55-26.2-78.7-45.7l-31.4-25.9-93.4 33.2c-17-22.9-31.2-47.6-42.6-73.6l75.5-64.5-6.5-40c-2.4-14.9-3.7-30.3-3.7-45.5 0-15.3 1.2-30.6 3.7-45.5l6.5-40-75.5-64.5c11.3-26.1 25.6-50.7 42.6-73.6l93.4 33.2 31.4-25.9c23.7-19.5 50.2-34.9 78.7-45.7l37.9-14.3 17.9-97.2c28.1-3.2 56.8-3.2 85 0l17.9 97 38.1 14.3c28.7 10.8 55.4 26.2 79.3 45.8l31.4 25.8 92.8-32.9c17 22.9 31.2 47.6 42.6 73.6L781.8 426l6.5 39.9zM512 326c-97.2 0-176 78.8-176 176s78.8 176 176 176 176-78.8 176-176-78.8-176-176-176zm79.2 255.2A111.6 111.6 0 01512 614c-29.9 0-58-11.7-79.2-32.8A111.6 111.6 0 01400 502c0-29.9 11.7-58 32.8-79.2C454 401.6 482.1 390 512 390c29.9 0 58 11.6 79.2 32.8A111.6 111.6 0 01624 502c0 29.9-11.7 58-32.8 79.2z" />
    </svg>
  )
}

function DragIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="currentColor"
    >
      <circle cx="4.5" cy="3" r="1.2" />
      <circle cx="9.5" cy="3" r="1.2" />
      <circle cx="4.5" cy="7" r="1.2" />
      <circle cx="9.5" cy="7" r="1.2" />
      <circle cx="4.5" cy="11" r="1.2" />
      <circle cx="9.5" cy="11" r="1.2" />
    </svg>
  )
}

interface SettingsColumn {
  key: string
  title: ReactNode
  /** 必显列：不能禁用 */
  locked?: boolean
}

interface ColumnSettingsPanelProps {
  columns: SettingsColumn[]
  hiddenKeys: string[]
  /** 开关列显示 / 禁用 */
  onToggle: (key: string, visible: boolean) => void
  /** 把 fromKey 拖到 toKey 的位置 */
  onMove: (fromKey: string, toKey: string) => void
  onReset: () => void
}

/** 列设置浮层：拖拽排序 + 开关控制显示 / 禁用 */
function ColumnSettingsPanel({
  columns,
  hiddenKeys,
  onToggle,
  onMove,
  onReset,
}: ColumnSettingsPanelProps) {
  const [dragKey, setDragKey] = useState<string | null>(null)
  const visibleCount = columns.filter(
    (column) => !hiddenKeys.includes(column.key),
  ).length

  return (
    <div className="list-table__settings-panel">
      <div className="list-table__settings-head">
        <span className="list-table__settings-title">列设置</span>
        <span className="list-table__settings-hint">
          拖动调整顺序，关闭开关禁用该列
        </span>
      </div>

      <ul className="list-table__settings-list">
        {columns.map((column) => {
          const visible = !hiddenKeys.includes(column.key)
          // 必显列不能禁用；只剩一列时也不允许再关
          const switchDisabled =
            column.locked === true || (visible && visibleCount <= 1)
          return (
            <li
              key={column.key}
              className={`list-table__settings-item${
                dragKey === column.key ? ' is-dragging' : ''
              }`}
              draggable
              onDragStart={(event) => {
                setDragKey(column.key)
                if (event.dataTransfer) {
                  event.dataTransfer.effectAllowed = 'move'
                }
              }}
              onDragOver={(event) => {
                event.preventDefault()
                if (event.dataTransfer) {
                  event.dataTransfer.dropEffect = 'move'
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                if (dragKey) {
                  onMove(dragKey, column.key)
                }
                setDragKey(null)
              }}
              onDragEnd={() => {
                setDragKey(null)
              }}
            >
              <span className="list-table__settings-drag" title="拖动排序">
                <DragIcon />
              </span>
              <span
                className={`list-table__settings-name${
                  visible ? '' : ' is-disabled'
                }`}
              >
                {column.title}
              </span>
              {column.locked ? (
                <span
                  className="list-table__settings-lock"
                  title="该列不能禁用"
                >
                  必显
                </span>
              ) : null}
              <Switch
                size="small"
                checked={visible}
                disabled={switchDisabled}
                aria-label={`列开关 ${column.key}`}
                onChange={(checked) => {
                  onToggle(column.key, checked)
                }}
              />
            </li>
          )
        })}
      </ul>

      <div className="list-table__settings-footer">
        <Button size="small" onClick={onReset}>
          重置
        </Button>
      </div>
    </div>
  )
}

export default function ListTable<T>({
  columns = [],
  dataSource = [],
  onHeight,
  cacheId,
  operation = [],
  onOperation,
  operationWidth = 100,
  expandable,
  onRow,
  rowHeight = DEFAULT_ROW_HEIGHT,
  rowSelection,
  rowKey = 'id',
  virtual = false,
  selectable = false,
  permissions = [],
  params,
  defaultParams,
  onParamsChange,
  selectionSummary = false,
}: ListTableProps<T>) {
  // 兼容旧属性 selectionSummary，同时支持新的 selectable 开关
  const enableSelection = selectionSummary || selectable
  const [tableHeight, setTableHeight] = useState<number | undefined>(undefined)
  // 已选单元格：`行主键值|列 key`
  const [selectedCells, setSelectedCells] = useState<Set<string>>(
    () => new Set(),
  )
  // 双击后切换为普通文本可选的单元格
  const [normalCellKey, setNormalCellKey] = useState<string | null>(null)
  const draggingRef = useRef(false)
  const dragMovedRef = useRef(false)
  const dragAnchorRef = useRef<{
    row: number
    col: number
    key: string
  } | null>(null)
  // 拖动结束后浏览器仍会派发 click，用于跳过这次点击
  const suppressClickRef = useRef(false)
  const [innerParams, setInnerParams] = useState<Record<string, unknown>>(
    () => ({ ...(params ?? defaultParams) }),
  )
  // 受控时以外部 params 为准，非受控时使用内部状态
  const currentParams = params ?? innerParams
  const [sortArr, setSortArr] = useState<string[]>(() =>
    readCachedKeys(cacheId ? `${cacheId}sort` : undefined),
  )
  const [hideArr, setHideArr] = useState<string[]>(() =>
    readCachedKeys(cacheId ? `${cacheId}hide` : undefined),
  )
  const [settingsOpen, setSettingsOpen] = useState(false)

  const tableRef = useRef<HTMLDivElement>(null)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onHeightRef = useRef(onHeight)
  const rowHeightRef = useRef(rowHeight)

  useEffect(() => {
    onHeightRef.current = onHeight
    rowHeightRef.current = rowHeight
  })

  // 根据父容器高度 + 表头高度计算表格可滚动高度
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(() => {
      const container = tableRef.current?.parentNode
      if (!(container instanceof HTMLElement)) {
        return
      }

      const headerHeight =
        tableRef.current?.querySelector('th.ant-table-cell')?.clientHeight ||
        DEFAULT_ROW_HEIGHT
      const newHeight = Math.max(
        MIN_TABLE_HEIGHT,
        container.clientHeight - headerHeight,
      )
      setTableHeight(newHeight)

      if (!onHeightRef.current) {
        return
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        const rows = Math.max(1, rowHeightRef.current)
        onHeightRef.current?.(
          Math.floor(newHeight / rows),
          newHeight,
          headerHeight,
        )
      }, 200)
    })

    if (tableRef.current?.parentNode instanceof Element) {
      observer.observe(tableRef.current.parentNode)
    }

    return () => {
      observer.disconnect()
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  /** 写回筛选参数：受控时交给外部，非受控时同步内部状态 */
  const handleFilterChange = useCallback(
    (filter: ListTableFilter, value: ListTableFilterValue) => {
      const next: Record<string, unknown> = { ...currentParams }

      const write = (key: string, nextValue: unknown) => {
        if (
          nextValue === undefined ||
          nextValue === null ||
          nextValue === ''
        ) {
          delete next[key]
          return
        }
        next[key] = nextValue
      }

      if (Array.isArray(filter.param)) {
        const values = Array.isArray(value) ? value : []
        write(filter.param[0], values[0])
        write(filter.param[1], values[1])
      } else {
        write(filter.param, value)
      }

      if (!params) {
        setInnerParams(next)
      }
      onParamsChange?.(next, { param: filter.param, value, params: next })
    },
    [currentParams, params, onParamsChange],
  )

  /** 给带 filter 的列注入表头筛选控件 */
  const injectFilterHeader = useCallback(
    (column: ExtendedColumnType<T>): ExtendedColumnType<T> => {
      const { filter } = column
      if (!filter) {
        return column
      }

      const value = Array.isArray(filter.param)
        ? filter.param.map((key) => currentParams[key])
        : currentParams[filter.param]

      return {
        ...column,
        onHeaderCell: (col) => {
          const base = column.onHeaderCell?.(col) ?? {}
          const additional: HTMLAttributes<HTMLElement> & {
            headerFilter?: ReactNode
          } = {
            ...base,
            headerFilter: (
              <FilterControl
                filter={filter}
                value={value}
                onChange={(next) => {
                  handleFilterChange(filter, next)
                }}
              />
            ),
          }
          return additional
        },
      }
    },
    [currentParams, handleFilterChange],
  )

  /** 点击切换单元格选中态 */
  const handleCellClick = useCallback((cellKey: string) => {
    setSelectedCells((prev) => {
      const next = new Set(prev)
      if (next.has(cellKey)) {
        next.delete(cellKey)
      } else {
        next.add(cellKey)
      }
      return next
    })
  }, [])

  /** 给数值单元格添加统计数据，并支持点击选中 / 取消 */
  const injectNumericCell = useCallback(
    (column: ExtendedColumnType<T>): ExtendedColumnType<T> => {
      const { dataIndex } = column
      // 列配置 selectable: false 时退出选中统计
      if (
        dataIndex === undefined ||
        dataIndex === null ||
        column.selectable === false
      ) {
        return column
      }

      return {
        ...column,
        onCell: (record) => {
          const base = column.onCell?.(record) ?? {}
          const value = toNumericValue(readColumnValue(record, dataIndex))
          if (value === undefined) {
            return base
          }

          const cellKey = toCellKey(
            readColumnValue(record, rowKey),
            column.key,
          )
          const isNormal = normalCellKey === cellKey
          const selected = !isNormal && selectedCells.has(cellKey)
          const className = [
            base.className,
            selected ? SELECTED_CELL_CLASS : '',
            isNormal ? NORMAL_CELL_CLASS : '',
          ]
            .filter(Boolean)
            .join(' ')

          const cellProps: TdHTMLAttributes<HTMLTableCellElement> & {
            'data-list-value'?: string
            'data-list-cell'?: string
          } = {
            ...base,
            className: className || undefined,
            // 让单元格可以接收焦点（含双击后的文本聚焦）
            tabIndex: -1,
            'data-list-value': String(value),
            'data-list-cell': cellKey,
            onClick: (event) => {
              base.onClick?.(event)
              if (suppressClickRef.current) {
                suppressClickRef.current = false
                return
              }
              // 普通可选状态的单元格：保持文字选择，不参与统计选中
              if (cellKey === normalCellKey) {
                return
              }
              setNormalCellKey(null)
              handleCellClick(cellKey)
            },
            onDoubleClick: (event) => {
              base.onDoubleClick?.(event)
            },
          }
          return cellProps
        },
      }
    },
    [handleCellClick, normalCellKey, rowKey, selectedCells],
  )

  const readCellPosition = (cell: HTMLTableCellElement) => {
    const row = cell.parentElement
    if (!(row instanceof HTMLTableRowElement)) {
      return null
    }
    return { row: row.sectionRowIndex, col: cell.cellIndex }
  }

  /** 收集矩形范围内的数值单元格 key */
  const collectCellKeys = (rect: {
    rowStart: number
    rowEnd: number
    colStart: number
    colEnd: number
  }) => {
    const keys: string[] = []
    tableRef.current
      ?.querySelectorAll<HTMLTableCellElement>('td[data-list-cell]')
      .forEach((cell) => {
        const row = cell.parentElement
        if (!(row instanceof HTMLTableRowElement)) {
          return
        }
        const inRange =
          row.sectionRowIndex >= rect.rowStart &&
          row.sectionRowIndex <= rect.rowEnd &&
          cell.cellIndex >= rect.colStart &&
          cell.cellIndex <= rect.colEnd
        if (inRange && cell.dataset.listCell) {
          keys.push(cell.dataset.listCell)
        }
      })
    return keys
  }

  /** 双击任意单元格：选中单元格文字；数值单元格同时切换为普通可选 */
  const handleCellDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!enableSelection) {
      return
    }
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const cell = target.closest('td')
    if (!(cell instanceof HTMLTableCellElement)) {
      return
    }
    const row = cell.parentElement
    if (!(row instanceof HTMLTableRowElement)) {
      return
    }

    // 使用自定义选区，避免浏览器默认的单词选择
    event.preventDefault()

    const cellKey = cell.dataset.listCell
    if (cellKey) {
      setSelectedCells((prev) => {
        if (!prev.has(cellKey)) {
          return prev
        }
        const next = new Set(prev)
        next.delete(cellKey)
        return next
      })
      setNormalCellKey(cellKey)
      cell.focus()
    }

    const selection =
      typeof window === 'undefined' ? null : window.getSelection()
    if (selection) {
      const range = document.createRange()
      range.selectNodeContents(cell)
      selection.removeAllRanges()
      selection.addRange(range)
    }
  }

  const handleCellMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!enableSelection) {
      return
    }
    suppressClickRef.current = false
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const cell = target.closest('td')
    if (!(cell instanceof HTMLTableCellElement) || !cell.dataset.listCell) {
      return
    }
    // 双击切换成普通可选的单元格允许正常选择文字，不进入统计拖动
    if (cell.dataset.listCell === normalCellKey) {
      return
    }
    const position = readCellPosition(cell)
    if (!position) {
      return
    }

    // 在其它可选单元格上开始拖动时，恢复之前的普通可选状态
    setNormalCellKey(null)
    // 防止拖动时选中文字
    event.preventDefault()
    draggingRef.current = true
    dragMovedRef.current = false
    dragAnchorRef.current = {
      row: position.row,
      col: position.col,
      key: cell.dataset.listCell,
    }
  }

  const handleCellMouseOver = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!enableSelection || !draggingRef.current) {
      return
    }
    const anchor = dragAnchorRef.current
    if (!anchor) {
      return
    }
    const target = event.target
    if (!(target instanceof Element)) {
      return
    }
    const cell = target.closest('td')
    if (!(cell instanceof HTMLTableCellElement)) {
      return
    }
    const position = readCellPosition(cell)
    if (!position) {
      return
    }
    if (position.row === anchor.row && position.col === anchor.col) {
      return
    }

    // 进入其它单元格才算拖动，避免与单击冲突
    dragMovedRef.current = true
    const keys = collectCellKeys({
      rowStart: Math.min(anchor.row, position.row),
      rowEnd: Math.max(anchor.row, position.row),
      colStart: Math.min(anchor.col, position.col),
      colEnd: Math.max(anchor.col, position.col),
    })
    setSelectedCells(new Set(keys))
  }

  // 松开鼠标结束拖动；拖动后的那次 click 需要忽略
  useEffect(() => {
    const handleMouseUp = () => {
      if (!draggingRef.current) {
        return
      }
      draggingRef.current = false
      dragAnchorRef.current = null
      if (dragMovedRef.current) {
        dragMovedRef.current = false
        suppressClickRef.current = true
        // 拖动结束可能不派发 click，下一轮事件循环后恢复
        window.setTimeout(() => {
          suppressClickRef.current = false
        }, 0)
      }
    }

    window.addEventListener('mouseup', handleMouseUp)
    return () => {
      window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  // 点击选中单元格 / 统计条以外的地方时，清空所有选中
  useEffect(() => {
    if (
      !enableSelection ||
      (selectedCells.size === 0 && normalCellKey === null)
    ) {
      return
    }

    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof Element)) {
        return
      }
      // 拖动结束产生的 click 不处理
      if (suppressClickRef.current) {
        return
      }
      // 统计提示区域内的点击保留选中
      if (target.closest('.list-table__summary')) {
        return
      }
      // 点击数值单元格由单元格自身处理选中 / 取消
      if (target.closest('td[data-list-cell]')) {
        return
      }
      setNormalCellKey(null)
      setSelectedCells(new Set())
    }

    document.addEventListener('click', handleDocumentClick)
    return () => {
      document.removeEventListener('click', handleDocumentClick)
    }
  }, [enableSelection, selectedCells.size, normalCellKey])

  /** 根据当前选中的单元格统计数值 */
  const cellSummary = useMemo<CellSummary | null>(() => {
    if (!enableSelection || selectedCells.size === 0) {
      return null
    }

    const values: number[] = []
    dataSource.forEach((row) => {
      const rowKeyValue = readColumnValue(row, rowKey)
      columns.forEach((column) => {
        if (
          column.dataIndex === undefined ||
          column.dataIndex === null ||
          column.selectable === false
        ) {
          return
        }
        if (!selectedCells.has(toCellKey(rowKeyValue, column.key))) {
          return
        }
        const value = toNumericValue(readColumnValue(row, column.dataIndex))
        if (value !== undefined) {
          values.push(value)
        }
      })
    })

    return computeCellSummary(values)
  }, [enableSelection, selectedCells, dataSource, columns, rowKey])

  const handleClearSummary = () => {
    setNormalCellKey(null)
    setSelectedCells(new Set())
  }

  /** 所有可配置列的 key（当前 columns 顺序） */
  const columnKeys = useMemo(
    () => columns.map((column) => String(column.key)),
    [columns],
  )

  /** cannotHide 的列：始终显示，不能被禁用 */
  const requiredKeys = useMemo(
    () =>
      columns
        .filter((column) => column.cannotHide)
        .map((column) => String(column.key)),
    [columns],
  )

  /**
   * 实际生效的禁用列表：
   * - 必显列永远不参与禁用
   * - 旧缓存把列全部禁用时，保底显示第一列
   */
  const hiddenKeys = useMemo(() => {
    const hidden = hideArr.filter((key) => !requiredKeys.includes(key))
    const hasVisible = columnKeys.some((key) => !hidden.includes(key))
    if (hasVisible || columnKeys.length === 0) {
      return hidden
    }
    return hidden.filter((key) => key !== columnKeys[0])
  }, [hideArr, requiredKeys, columnKeys])

  /** 列设置面板数据：按当前排序展示所有可配置列 */
  const settingsColumns = useMemo<SettingsColumn[]>(
    () =>
      sortColumns(columns, sortArr).map((column) => {
        const key = String(column.key)
        return {
          key,
          title:
            typeof column.title === 'function'
              ? key
              : (column.title ?? key),
          locked: column.cannotHide === true,
        }
      }),
    [columns, sortArr],
  )

  const persistSort = (next: string[]) => {
    // 新增列不在旧缓存里，写缓存时只保留当前列，避免残留失效 key
    const cleaned = next.filter((key) => columnKeys.includes(key))
    setSortArr(cleaned)
    writeCachedKeys(cacheId ? `${cacheId}sort` : undefined, cleaned)
  }

  const persistHide = (next: string[]) => {
    const cleaned = next.filter((key) => columnKeys.includes(key))
    setHideArr(cleaned)
    writeCachedKeys(cacheId ? `${cacheId}hide` : undefined, cleaned)
  }

  const handleToggleColumn = (key: string, visible: boolean) => {
    if (!cacheId || requiredKeys.includes(key)) {
      return
    }

    if (visible) {
      persistHide(hiddenKeys.filter((item) => item !== key))
      return
    }

    // 至少保留一列可显示
    const visibleKeys = columnKeys.filter(
      (item) => !hiddenKeys.includes(item),
    )
    if (visibleKeys.length <= 1) {
      return
    }
    persistHide([...hiddenKeys, key])
  }

  const handleMoveColumn = (fromKey: string, toKey: string) => {
    if (!cacheId || fromKey === toKey) {
      return
    }
    const keys = settingsColumns.map((item) => item.key)
    const from = keys.indexOf(fromKey)
    const to = keys.indexOf(toKey)
    if (from < 0 || to < 0) {
      return
    }
    const next = [...keys]
    next.splice(from, 1)
    next.splice(to, 0, fromKey)
    persistSort(next)
  }

  const handleResetSettings = () => {
    if (!cacheId) {
      return
    }
    setSortArr([])
    setHideArr([])
    writeCachedKeys(`${cacheId}sort`, [])
    writeCachedKeys(`${cacheId}hide`, [])
  }

  /** 实际展示的数据列（已应用排序 / 禁用 / 表头筛选，不含操作列） */
  const dataColumns = useMemo(() => {
    let next: ExtendedColumnType<T>[] = [...columns]

    // 应用本地保存的列排序
    next = sortColumns(next, sortArr)

    // 应用本地保存的列禁用
    if (hiddenKeys.length > 0) {
      next = next.filter((item) => !hiddenKeys.includes(String(item.key)))
    }

    // 表头筛选控件
    next = next.map(injectFilterHeader)

    // 数值单元格标记，供点击选中统计
    if (enableSelection) {
      next = next.map(injectNumericCell)
    }

    if (operation.length === 0) {
      return next
    }

    return [
      ...next,
      {
        title: '操作',
        dataIndex: 'operation_row',
        key: 'operation_row',
        width: operationWidth,
        fixed: 'right',
        render: (_: unknown, row: T, index: number) => (
          <div className="list-table__operations">
            {operation.map((item) => {
              const disabled = item.disabled?.(row)
              const visible = !item.visible || item.visible(row)
              if (!visible || !hasOperationPermission(item, permissions)) {
                return null
              }

              if (item.confirm) {
                return (
                  <Popconfirm
                    key={item.id}
                    title={item.confirm.title}
                    description={item.confirm.description}
                    onConfirm={() => onOperation?.(item.id, row, index)}
                    okText={item.confirm.okText || '确认'}
                    cancelText={item.confirm.cancelText || '取消'}
                    disabled={disabled}
                  >
                    <Button
                      className="list-table__operation"
                      variant="link"
                      color={item.color || 'primary'}
                      disabled={disabled}
                    >
                      {item.text}
                    </Button>
                  </Popconfirm>
                )
              }

              return (
                <Button
                  key={item.id}
                  className="list-table__operation"
                  variant="link"
                  color={item.color || 'primary'}
                  disabled={disabled}
                  onClick={() => onOperation?.(item.id, row, index)}
                >
                  {item.text}
                </Button>
              )
            })}
          </div>
        ),
      },
    ] as ExtendedColumnType<T>[]
  }, [
    columns,
    sortArr,
    hiddenKeys,
    operation,
    onOperation,
    operationWidth,
    permissions,
    injectFilterHeader,
    injectNumericCell,
    enableSelection,
  ])

  const isScroll = useMemo(() => {
    const contentHeight = dataSource.length * rowHeight
    return tableHeight !== undefined && contentHeight > tableHeight
  }, [dataSource.length, rowHeight, tableHeight])

  return (
    <div
      className={`list-table${
        enableSelection ? ' list-table--selectable' : ''
      }`}
      onMouseDown={handleCellMouseDown}
      onMouseOver={handleCellMouseOver}
      onDoubleClick={handleCellDoubleClick}
    >
      <div className="list-table__scroll" ref={tableRef}>
        <Table
          className={isScroll ? undefined : 'list-table--auto-height'}
          columns={dataColumns as TableColumnsType<T>}
          components={TABLE_COMPONENTS}
          pagination={false}
          size="small"
          dataSource={dataSource}
          expandable={expandable}
          rowSelection={rowSelection}
          virtual={virtual}
          rowKey={rowKey}
          onRow={(record, index) => {
            onRow?.(record, index ?? 0)
            return {}
          }}
          scroll={{
            x: 'max-content',
            y: isScroll ? tableHeight : undefined,
          }}
        />
      </div>

      {cacheId && settingsColumns.length > 0 ? (
        <Popover
          trigger="click"
          placement="bottomRight"
          open={settingsOpen}
          onOpenChange={setSettingsOpen}
          content={
            <ColumnSettingsPanel
              columns={settingsColumns}
              hiddenKeys={hiddenKeys}
              onToggle={handleToggleColumn}
              onMove={handleMoveColumn}
              onReset={handleResetSettings}
            />
          }
        >
          <button
            type="button"
            className={`list-table__settings${
              settingsOpen ? ' is-open' : ''
            }`}
            aria-label="列设置"
            title="列设置"
          >
            <SettingIcon />
          </button>
        </Popover>
      ) : null}

      {cellSummary ? (
        <div className="list-table__summary" role="status">
          <span className="list-table__summary-item">
            已选 <strong>{cellSummary.count}</strong> 项
          </span>
          <span className="list-table__summary-item">
            平均值{' '}
            <strong>{formatSummaryValue(cellSummary.avg)}</strong>
          </span>
          <span className="list-table__summary-item">
            总计 <strong>{formatSummaryValue(cellSummary.sum)}</strong>
          </span>
          <span className="list-table__summary-item">
            最大值 <strong>{formatSummaryValue(cellSummary.max)}</strong>
          </span>
          <span className="list-table__summary-item">
            最小值 <strong>{formatSummaryValue(cellSummary.min)}</strong>
          </span>
          <button
            type="button"
            className="list-table__summary-clear"
            aria-label="清除统计"
            title="清除统计"
            onClick={handleClearSummary}
          >
            ×
          </button>
        </div>
      ) : null}
    </div>
  )
}
