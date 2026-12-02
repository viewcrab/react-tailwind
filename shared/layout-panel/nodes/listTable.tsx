import {
  AutoComplete,
  Button,
  Divider,
  Input,
  Segmented,
  Select,
  Space,
  Typography,
} from 'antd'
import type { TableRowSelection } from 'antd/es/table/interface'
import { useMemo, useState } from 'react'

import ListTable from '../../components/list-table'
import type {
  ExtendedColumnType,
  Operation as ListTableOperationItem,
  OperationColor,
} from '../../components/list-table'
import { readResponseField } from '../api'
import {
  Field,
  getFieldPopupContainer,
  SizeInput,
} from '../components/Fields'
import type { VariableScope } from '../expression'
import { TrashIcon } from '../icons'
import {
  toApiNames,
  toOptionalNumber,
  toOptionalString,
} from '../normalize'
import { formatSize, isSizeUnit } from '../size'
import type {
  ApiDefinition,
  LayoutNode,
  LayoutNodeDefinition,
  ListTableColumn,
  ListTableNodeProps,
  ListTableOperation,
  ListTableSelectionType,
  SettingsProps,
  TriggerApisHandler,
} from '../types'

type RowRecord = Record<string, unknown>

const OPERATION_COLORS: OperationColor[] = [
  'default',
  'primary',
  'danger',
  'blue',
  'purple',
  'cyan',
  'green',
  'magenta',
  'pink',
  'red',
  'orange',
  'yellow',
  'volcano',
  'geekblue',
  'lime',
  'gold',
]

const OPERATION_COLOR_OPTIONS: { label: string; value: OperationColor }[] = [
  { label: '主要 primary', value: 'primary' },
  { label: '危险 danger', value: 'danger' },
  { label: '默认 default', value: 'default' },
  { label: '绿色 green', value: 'green' },
  { label: '蓝色 blue', value: 'blue' },
  { label: '橙色 orange', value: 'orange' },
  { label: '红色 red', value: 'red' },
  { label: '紫色 purple', value: 'purple' },
  { label: '青色 cyan', value: 'cyan' },
  { label: '金色 gold', value: 'gold' },
]

const defaultProps: ListTableNodeProps = {
  columns: [],
  operations: [],
  rowKey: 'id',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOperationColor(value: unknown): value is OperationColor {
  return (
    typeof value === 'string' &&
    (OPERATION_COLORS as string[]).includes(value)
  )
}

const SELECTION_TYPE_OPTIONS: {
  label: string
  value: ListTableSelectionType
}[] = [
  { label: '无', value: 'none' },
  { label: '多选 checkbox', value: 'checkbox' },
  { label: '单选 radio', value: 'radio' },
]

function isListTableSelectionType(
  value: unknown,
): value is ListTableSelectionType {
  return value === 'none' || value === 'checkbox' || value === 'radio'
}

/** 解析数据变量中的 JSON 数组 */
export function parseListTableRows(
  value: string | undefined,
): RowRecord[] {
  if (!value) {
    return []
  }
  try {
    const parsed: unknown = JSON.parse(value)
    if (!Array.isArray(parsed)) {
      return []
    }
    return parsed.filter(isRecord)
  } catch {
    return []
  }
}

/** 点击行操作时把行数据转成接口可用的作用域补丁 */
export function buildListTableRowScope(row: RowRecord): VariableScope {
  const scope: VariableScope = {}
  for (const [key, value] of Object.entries(row)) {
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    ) {
      continue
    }
    const text = String(value)
    scope[key] = text
    scope[`row.${key}`] = text
  }
  return scope
}

/** 解析绑定参数中的行选择值（多选为英文逗号拼接） */
export function parseListTableSelection(
  value: string | undefined,
): string[] {
  if (!value) {
    return []
  }
  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

/** 把行选择结果序列化进参数：单选只保留第一个，多选逗号拼接 */
export function serializeListTableSelection(
  values: string[],
  type: ListTableSelectionType,
): string {
  return type === 'radio' ? (values[0] ?? '') : values.join(',')
}

function toCellText(value: unknown): string {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return String(value)
}

function buildColumns(
  columns: ListTableColumn[],
): ExtendedColumnType<RowRecord>[] {
  return columns
    .filter((column) => column.key.trim().length > 0)
    .map((column) => ({
      key: column.key,
      dataIndex: column.key,
      title: column.title.trim().length > 0 ? column.title : column.key,
      width: formatSize(column.width, column.widthUnit),
      ellipsis: true,
      render: (_: unknown, row: RowRecord) =>
        toCellText(readResponseField(row, column.key)),
    }))
}

interface ListTableRuntimeProps {
  node: LayoutNode<ListTableNodeProps>
  scope?: VariableScope
  onParamChange?: (name: string, value: string) => void
  onTriggerApis?: TriggerApisHandler
}

function ListTableNode({
  node,
  scope,
  onParamChange,
  onTriggerApis,
}: ListTableRuntimeProps) {
  const props = node.props
  const dataVariable =
    typeof props.dataVariable === 'string' ? props.dataVariable : ''
  const rows = parseListTableRows(
    dataVariable ? scope?.[dataVariable] : undefined,
  )

  const selectionType = props.selectionType ?? 'none'
  const selectionBinding =
    typeof props.selectionBinding === 'string' ? props.selectionBinding : ''
  const [localSelection, setLocalSelection] = useState<string[]>([])
  const selectedValues = selectionBinding
    ? parseListTableSelection(scope?.[selectionBinding])
    : localSelection
  const rowKeyField = props.rowKey || 'id'
  const selectedRowKeys =
    selectionType === 'none'
      ? []
      : rows
          .map((row) => row[rowKeyField])
          .filter(
            (key): key is string | number =>
              typeof key === 'string' || typeof key === 'number',
          )
          .filter((key) => selectedValues.includes(String(key)))

  const rowSelection: TableRowSelection<RowRecord> | undefined =
    selectionType === 'none'
      ? undefined
      : {
          type: selectionType === 'radio' ? 'radio' : 'checkbox',
          selectedRowKeys,
          onChange: (keys) => {
            const values = keys.map(String)
            if (!selectionBinding) {
              setLocalSelection(values)
              return
            }
            onParamChange?.(
              selectionBinding,
              serializeListTableSelection(values, selectionType),
            )
          },
        }

  const columns = useMemo(
    () => buildColumns(props.columns ?? []),
    [props.columns],
  )

  /** 生成唯一操作 id，并保留原始配置以读取绑定的接口 */
  const entries = useMemo(
    () =>
      (props.operations ?? []).map((operation, index) => ({
        id:
          operation.id.trim().length > 0
            ? operation.id.trim()
            : `operation-${index}`,
        text:
          operation.text.trim().length > 0
            ? operation.text.trim()
            : `操作${index + 1}`,
        config: operation,
      })),
    [props.operations],
  )

  const operations = useMemo<ListTableOperationItem<RowRecord>[]>(
    () =>
      entries.map(({ id, text, config }) => ({
        id,
        text,
        color: config.color,
        confirm:
          config.confirmTitle && config.confirmTitle.trim().length > 0
            ? {
                title: config.confirmTitle,
                description: config.confirmDescription ?? '',
              }
            : undefined,
      })),
    [entries],
  )

  const handleOperation = (id: string, row: RowRecord) => {
    const entry = entries.find((item) => item.id === id)
    const apis = toApiNames(entry?.config.apis)
    if (apis.length === 0 || !onTriggerApis) {
      return
    }
    onTriggerApis(apis, buildListTableRowScope(row))
  }

  return (
    <ListTable<RowRecord>
      columns={columns}
      dataSource={rows}
      rowKey={rowKeyField}
      rowSelection={rowSelection}
      operation={operations}
      operationWidth={formatSize(
        props.operationWidth,
        props.operationWidthUnit,
      )}
      onOperation={handleOperation}
    />
  )
}

function ColumnEditor({
  columns,
  onChange,
}: {
  columns: ListTableColumn[]
  onChange: (columns: ListTableColumn[]) => void
}) {
  const update = (index: number, patch: Partial<ListTableColumn>) => {
    onChange(
      columns.map((column, current) =>
        current === index ? { ...column, ...patch } : column,
      ),
    )
  }

  return (
    <div className="lnp-schema">
      {columns.length === 0 ? (
        <Typography.Text type="secondary">
          暂无列，添加列后表格才会显示字段。
        </Typography.Text>
      ) : null}

      {columns.map((column, index) => (
        <div className="lnp-column-row" key={index}>
          <Input
            value={column.title}
            placeholder="列名"
            onChange={(event) => {
              update(index, { title: event.target.value })
            }}
          />
          <Input
            value={column.key}
            placeholder="字段，如 name"
            onChange={(event) => {
              update(index, { key: event.target.value })
            }}
          />
          <SizeInput
            value={column.width}
            unit={column.widthUnit}
            placeholder="宽度"
            max={2000}
            onChange={(next, unit) => {
              update(index, { width: next, widthUnit: unit })
            }}
          />
          <Button
            type="text"
            danger
            aria-label="删除列"
            onClick={() => {
              onChange(columns.filter((_, current) => current !== index))
            }}
          >
            <TrashIcon />
          </Button>
        </div>
      ))}

      <Button
        onClick={() => {
          onChange([...columns, { key: '', title: '' }])
        }}
      >
        添加列
      </Button>
    </div>
  )
}

function OperationEditor({
  operations,
  apis,
  onChange,
}: {
  operations: ListTableOperation[]
  apis: ApiDefinition[]
  onChange: (operations: ListTableOperation[]) => void
}) {
  const update = (index: number, patch: Partial<ListTableOperation>) => {
    onChange(
      operations.map((operation, current) =>
        current === index ? { ...operation, ...patch } : operation,
      ),
    )
  }

  return (
    <div className="lnp-api-list">
      {operations.map((operation, index) => (
        <div className="lnp-api" key={index}>
          <div className="lnp-api__head">
            <Input
              value={operation.text}
              placeholder="按钮文字"
              onChange={(event) => {
                update(index, { text: event.target.value })
              }}
            />
            <Input
              value={operation.id}
              placeholder="操作标识，如 delete"
              onChange={(event) => {
                update(index, { id: event.target.value })
              }}
            />
            <Button
              type="text"
              danger
              aria-label="删除操作"
              onClick={() => {
                onChange(
                  operations.filter((_, current) => current !== index),
                )
              }}
            >
              <TrashIcon />
            </Button>
          </div>

          <div className="lnp-settings__row">
            <Field title="颜色">
              <Select<OperationColor>
                value={operation.color ?? 'primary'}
                options={OPERATION_COLOR_OPTIONS}
                style={{ width: '100%' }}
                getPopupContainer={getFieldPopupContainer}
                onChange={(value) => {
                  update(index, { color: value })
                }}
              />
            </Field>

            <Field title="二次确认标题">
              <Input
                value={operation.confirmTitle ?? ''}
                placeholder="留空不确认"
                onChange={(event) => {
                  update(index, {
                    confirmTitle: toOptionalString(event.target.value),
                  })
                }}
              />
            </Field>
          </div>

          {operation.confirmTitle ? (
            <Field title="二次确认描述">
              <Input
                value={operation.confirmDescription ?? ''}
                placeholder="例如：删除后不可恢复"
                onChange={(event) => {
                  update(index, {
                    confirmDescription: toOptionalString(event.target.value),
                  })
                }}
              />
            </Field>
          ) : null}

          <Field title="点击触发接口">
            <Select<string[]>
              mode="multiple"
              allowClear
              maxTagCount="responsive"
              disabled={apis.length === 0}
              placeholder={apis.length > 0 ? '不触发' : '根布局未定义接口'}
              value={operation.apis ?? []}
              options={apis
                .filter((api) => api.name.length > 0)
                .map((api) => ({
                  label: `${api.name}（${api.method}）`,
                  value: api.name,
                }))}
              popupMatchSelectWidth={false}
              style={{ width: '100%' }}
              getPopupContainer={getFieldPopupContainer}
              onChange={(value) => {
                update(index, {
                  apis: value.length > 0 ? value : undefined,
                })
              }}
            />
          </Field>

          <Typography.Text type="secondary">
            行数据可在接口中用 {'{{row.字段}}'} 或 {'{{字段}}'} 引用。
          </Typography.Text>
        </div>
      ))}

      <Button
        onClick={() => {
          onChange([...operations, { id: '', text: '' }])
        }}
      >
        添加操作
      </Button>
    </div>
  )
}

function ListTableSettings({
  node,
  onChange,
  params = [],
  variables = [],
  apis = [],
}: SettingsProps<ListTableNodeProps>) {
  const {
    dataVariable,
    columns = [],
    operations = [],
    operationWidth,
    operationWidthUnit,
    selectionType = 'none',
    selectionBinding,
    rowKey,
    width,
    widthUnit,
    height,
    heightUnit,
  } = node.props

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Field title="数据变量">
        <AutoComplete
          value={dataVariable ?? ''}
          options={variables
            .filter((variable) => variable.key.length > 0)
            .map((variable) => ({ value: variable.key }))}
          placeholder="变量名（值为 JSON 数组）"
          style={{ width: '100%' }}
          getPopupContainer={getFieldPopupContainer}
          onChange={(value) => {
            onChange({ dataVariable: toOptionalString(value.trim()) })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        变量值需为 JSON 数组，可通过接口的「返回值赋值」把列表字段映射到变量。
      </Typography.Text>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        列
      </Divider>

      <ColumnEditor
        columns={columns}
        onChange={(next) => {
          onChange({ columns: next })
        }}
      />

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        操作列
      </Divider>

      <OperationEditor
        operations={operations}
        apis={apis}
        onChange={(next) => {
          onChange({ operations: next })
        }}
      />

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        行选择
      </Divider>

      <Field title="选择方式">
        <Segmented
          block
          options={SELECTION_TYPE_OPTIONS}
          value={selectionType}
          onChange={(value) => {
            if (isListTableSelectionType(value)) {
              onChange({ selectionType: value })
            }
          }}
        />
      </Field>

      {selectionType !== 'none' ? (
        <>
          <Field title="选择结果绑定参数">
            <AutoComplete
              value={selectionBinding ?? ''}
              options={params
                .filter((param) => param.key.length > 0)
                .map((param) => ({ value: param.key }))}
              placeholder="参数名"
              style={{ width: '100%' }}
              getPopupContainer={getFieldPopupContainer}
              onChange={(value) => {
                onChange({
                  selectionBinding: toOptionalString(value.trim()),
                })
              }}
            />
          </Field>

          <Typography.Text type="secondary">
            多选时参数值用英文逗号拼接；单选只保留一个值。
          </Typography.Text>
        </>
      ) : null}

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        尺寸
      </Divider>

      <div className="lnp-settings__row">
        <Field title="行主键">
          <Input
            value={rowKey ?? ''}
            placeholder="id"
            onChange={(event) => {
              onChange({ rowKey: toOptionalString(event.target.value.trim()) })
            }}
          />
        </Field>

        <Field title="操作列宽">
          <SizeInput
            value={operationWidth}
            unit={operationWidthUnit}
            placeholder="100"
            max={1000}
            onChange={(next, unit) => {
              onChange({ operationWidth: next, operationWidthUnit: unit })
            }}
          />
        </Field>
      </div>

      <div className="lnp-settings__row">
        <Field title="宽度">
          <SizeInput
            value={width}
            unit={widthUnit}
            onChange={(next, unit) => {
              onChange({ width: next, widthUnit: unit })
            }}
          />
        </Field>

        <Field title="高度">
          <SizeInput
            value={height}
            unit={heightUnit}
            onChange={(next, unit) => {
              onChange({ height: next, heightUnit: unit })
            }}
          />
        </Field>
      </div>

      <Typography.Text type="secondary">
        表格需要确定高度才能计算滚动区域；留空时跟随父容器高度，也可以拖动右下角手柄调整。
      </Typography.Text>
    </Space>
  )
}

function normalizeColumns(value: unknown): ListTableColumn[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .filter(isRecord)
    .map((item) => ({
      key: typeof item.key === 'string' ? item.key.trim() : '',
      title: typeof item.title === 'string' ? item.title.trim() : '',
      width: toOptionalNumber(item.width),
      widthUnit: isSizeUnit(item.widthUnit) ? item.widthUnit : undefined,
    }))
    .filter((column) => column.key.length > 0)
}

function normalizeOperations(value: unknown): ListTableOperation[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .filter(isRecord)
    .map((item) => {
      const apis = toApiNames(item.apis)
      return {
        id: typeof item.id === 'string' ? item.id.trim() : '',
        text: typeof item.text === 'string' ? item.text.trim() : '',
        color: isOperationColor(item.color) ? item.color : undefined,
        confirmTitle: toOptionalString(item.confirmTitle),
        confirmDescription: toOptionalString(item.confirmDescription),
        apis: apis.length > 0 ? apis : undefined,
      }
    })
    .filter(
      (operation) =>
        operation.id.length > 0 || operation.text.length > 0,
    )
}

export const listTableDefinition: LayoutNodeDefinition<ListTableNodeProps> =
  {
    type: 'listTable',
    label: '列表表格',
    canHaveChildren: false,
    resizable: 'both',
    defaultProps,
    style: (node, { parent }) => {
      const parentIsRow = parent?.props.direction === 'row'
      const { width, widthUnit, height, heightUnit } = node.props
      const mainSize = parentIsRow ? width : height
      return {
        display: 'flex',
        minWidth: 0,
        minHeight: 0,
        width: formatSize(width, widthUnit),
        height: formatSize(height, heightUnit),
        flex: mainSize === undefined ? '1 1 auto' : '0 0 auto',
      }
    },
    render: ({ node, scope, onParamChange, onTriggerApis }) => (
      <ListTableNode
        node={node}
        scope={scope}
        onParamChange={onParamChange}
        onTriggerApis={onTriggerApis}
      />
    ),
    Settings: ListTableSettings,
    normalizeProps: (raw) => ({
      dataVariable: toOptionalString(raw.dataVariable),
      columns: normalizeColumns(raw.columns),
      operations: normalizeOperations(raw.operations),
      operationWidth: toOptionalNumber(raw.operationWidth),
      operationWidthUnit: isSizeUnit(raw.operationWidthUnit)
        ? raw.operationWidthUnit
        : undefined,
      selectionType: isListTableSelectionType(raw.selectionType)
        ? raw.selectionType
        : undefined,
      selectionBinding: toOptionalString(raw.selectionBinding),
      rowKey: toOptionalString(raw.rowKey),
      width: toOptionalNumber(raw.width),
      widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
      height: toOptionalNumber(raw.height),
      heightUnit: isSizeUnit(raw.heightUnit) ? raw.heightUnit : undefined,
    }),
  }
