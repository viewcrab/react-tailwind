import { Button, DatePicker, Input, Popconfirm, Select, Table } from 'antd'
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
import type { HTMLAttributes, ReactNode, ThHTMLAttributes } from 'react'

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
  permissions = [],
  params,
  defaultParams,
  onParamsChange,
}: ListTableProps<T>) {
  const [tableHeight, setTableHeight] = useState<number | undefined>(undefined)
  const [innerParams, setInnerParams] = useState<Record<string, unknown>>(
    () => ({ ...(params ?? defaultParams) }),
  )
  // 受控时以外部 params 为准，非受控时使用内部状态
  const currentParams = params ?? innerParams
  const [sortArr] = useState<string[]>(() =>
    readCachedKeys(cacheId ? `${cacheId}sort` : undefined),
  )
  const [hideArr] = useState<string[]>(() =>
    readCachedKeys(cacheId ? `${cacheId}hide` : undefined),
  )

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

  const calcColumns = useMemo(() => {
    let next: ExtendedColumnType<T>[] = [...columns]

    // 应用本地保存的列排序
    if (sortArr.length > 0) {
      const keyToIndex: Record<string, number> = {}
      sortArr.forEach((key, index) => {
        keyToIndex[key] = index
      })
      next = next.sort((a, b) => {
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

    // 应用本地保存的列隐藏
    if (hideArr.length > 0) {
      next = next.filter((item) => !hideArr.includes(String(item.key)))
    }

    // 表头筛选控件
    next = next.map(injectFilterHeader)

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
    hideArr,
    operation,
    onOperation,
    operationWidth,
    permissions,
    injectFilterHeader,
  ])

  const isScroll = useMemo(() => {
    const contentHeight = dataSource.length * rowHeight
    return tableHeight !== undefined && contentHeight > tableHeight
  }, [dataSource.length, rowHeight, tableHeight])

  return (
    <div className="list-table__scroll" ref={tableRef}>
      <Table
        className={isScroll ? undefined : 'list-table--auto-height'}
        columns={calcColumns as TableColumnsType<T>}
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
  )
}
