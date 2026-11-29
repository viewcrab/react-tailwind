import { Button, Popconfirm, Table } from 'antd'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TableColumnsType } from 'antd'

import './list-table.css'
import type { ExtendedColumnType, ListTableProps, Operation } from './types'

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
}: ListTableProps<T>) {
  const [tableHeight, setTableHeight] = useState<number | undefined>(undefined)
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
