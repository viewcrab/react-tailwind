import {
  AutoComplete,
  Button,
  Divider,
  Input,
  InputNumber,
  Segmented,
  Select,
  Space,
  Switch,
  Typography,
} from 'antd'

import {
  ColorField,
  Field,
  getFieldPopupContainer,
  SizeInput,
} from '../components/Fields'
import { buildContainerStyle } from '../containerStyle'
import { isSizeUnit } from '../size'
import { TrashIcon } from '../icons'
import {
  isFlexAlign,
  isFlexDirection,
  isFlexJustify,
  isOverflowValue,
  toNonNegativeNumber,
  toOptionalNumber,
  toOptionalString,
} from '../normalize'
import {
  ALIGN_OPTIONS,
  API_METHOD_OPTIONS,
  DIRECTION_OPTIONS,
  JUSTIFY_OPTIONS,
  OVERFLOW_OPTIONS,
} from '../options'
import { createId } from '../tree'
import type {
  ApiDefinition,
  ApiMethod,
  ApiResultMapping,
  FlexAlign,
  FlexJustify,
  LayoutNodeDefinition,
  OverflowValue,
  RootProps,
  SchemaField,
  SettingsProps,
} from '../types'

const defaultProps: RootProps = {
  direction: 'column',
  gap: 8,
  params: [],
  variables: [],
  apis: [],
}

function isApiMethod(value: unknown): value is ApiMethod {
  return (
    value === 'GET' ||
    value === 'POST' ||
    value === 'PUT' ||
    value === 'PATCH' ||
    value === 'DELETE'
  )
}

function normalizeEntries(value: unknown): SchemaField[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((item) => ({
      key: typeof item.key === 'string' ? item.key : '',
      value: typeof item.value === 'string' ? item.value : undefined,
    }))
}

function normalizeResultMappings(
  value: unknown,
): ApiResultMapping[] | undefined {
  if (!Array.isArray(value)) {
    return undefined
  }
  const mappings = value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((item) => ({
      field: typeof item.field === 'string' ? item.field.trim() : '',
      variable: typeof item.variable === 'string' ? item.variable.trim() : '',
    }))
    .filter(
      (mapping) => mapping.field.length > 0 && mapping.variable.length > 0,
    )
  return mappings.length > 0 ? mappings : undefined
}

function normalizeApis(value: unknown): ApiDefinition[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === 'object' && item !== null,
    )
    .map((item) => ({
      id:
        typeof item.id === 'string' && item.id.length > 0
          ? item.id
          : createId(),
      name: typeof item.name === 'string' ? item.name : '',
      method: isApiMethod(item.method) ? item.method : 'GET',
      url: typeof item.url === 'string' ? item.url : '',
      params: normalizeEntries(item.params),
      body: typeof item.body === 'string' ? item.body : undefined,
      resultMappings: normalizeResultMappings(item.resultMappings),
      resultVariable:
        typeof item.resultVariable === 'string' && item.resultVariable
          ? item.resultVariable
          : undefined,
      autoRun: item.autoRun === true,
    }))
}

function KeyValueEditor({
  entries,
  onChange,
  keyPlaceholder,
  valuePlaceholder,
  addLabel,
}: {
  entries: SchemaField[]
  onChange: (entries: SchemaField[]) => void
  keyPlaceholder: string
  valuePlaceholder: string
  addLabel: string
}) {
  const update = (index: number, patch: Partial<SchemaField>) => {
    onChange(
      entries.map((entry, current) =>
        current === index ? { ...entry, ...patch } : entry,
      ),
    )
  }

  return (
    <div className="lnp-schema">
      {entries.map((entry, index) => (
        <div className="lnp-schema__row" key={index}>
          <Input
            value={entry.key}
            placeholder={keyPlaceholder}
            onChange={(event) => {
              update(index, { key: event.target.value })
            }}
          />
          <Input
            value={entry.value ?? ''}
            placeholder={valuePlaceholder}
            onChange={(event) => {
              update(index, { value: event.target.value })
            }}
          />
          <Button
            type="text"
            danger
            aria-label="删除该项"
            onClick={() => {
              onChange(entries.filter((_, current) => current !== index))
            }}
          >
            <TrashIcon />
          </Button>
        </div>
      ))}

      <Button
        onClick={() => {
          onChange([...entries, { key: '', value: '' }])
        }}
      >
        {addLabel}
      </Button>
    </div>
  )
}

function ApiEditor({
  apis,
  variables,
  onChange,
}: {
  apis: ApiDefinition[]
  /** 可选的返回值变量（来自根布局「变量」） */
  variables: SchemaField[]
  onChange: (apis: ApiDefinition[]) => void
}) {
  const update = (id: string, patch: Partial<ApiDefinition>) => {
    onChange(
      apis.map((api) => (api.id === id ? { ...api, ...patch } : api)),
    )
  }

  return (
    <div className="lnp-api-list">
      {apis.map((api) => (
        <div className="lnp-api" key={api.id}>
          <div className="lnp-api__head">
            <Input
              value={api.name}
              placeholder="方法名，供子组件选择"
              onChange={(event) => {
                update(api.id, { name: event.target.value })
              }}
            />
            <Select<ApiMethod>
              value={api.method}
              options={API_METHOD_OPTIONS}
              getPopupContainer={getFieldPopupContainer}
              onChange={(value) => {
                update(api.id, { method: value })
              }}
            />
            <Button
              type="text"
              danger
              aria-label="删除接口"
              onClick={() => {
                onChange(apis.filter((item) => item.id !== api.id))
              }}
            >
              <TrashIcon />
            </Button>
          </div>

          <Input.TextArea
            value={api.url}
            placeholder="请求 URL，支持 {{变量}}"
            autoSize={{ minRows: 1, maxRows: 3 }}
            onChange={(event) => {
              update(api.id, { url: event.target.value })
            }}
          />

          <Typography.Text type="secondary">
            返回值赋值（code 为 0 / 200 时生效）
          </Typography.Text>

          <div className="lnp-schema">
            {(api.resultMappings ?? []).map((mapping, index) => (
              <div className="lnp-schema__row" key={index}>
                <Input
                  value={mapping.field}
                  placeholder="返回字段，如 data.name"
                  onChange={(event) => {
                    const next = (api.resultMappings ?? []).map(
                      (item, current) =>
                        current === index
                          ? { ...item, field: event.target.value }
                          : item,
                    )
                    update(api.id, { resultMappings: next })
                  }}
                />
                <AutoComplete
                  value={mapping.variable}
                  options={variables
                    .filter((variable) => variable.key.length > 0)
                    .map((variable) => ({ value: variable.key }))}
                  placeholder="变量名"
                  style={{ width: '100%' }}
                  getPopupContainer={getFieldPopupContainer}
                  onChange={(value) => {
                    const next = (api.resultMappings ?? []).map(
                      (item, current) =>
                        current === index
                          ? { ...item, variable: value.trim() }
                          : item,
                    )
                    update(api.id, { resultMappings: next })
                  }}
                />
                <Button
                  type="text"
                  danger
                  aria-label="删除字段映射"
                  onClick={() => {
                    const next = (api.resultMappings ?? []).filter(
                      (_, current) => current !== index,
                    )
                    update(api.id, {
                      resultMappings: next.length > 0 ? next : undefined,
                    })
                  }}
                >
                  <TrashIcon />
                </Button>
              </div>
            ))}

            <Button
              onClick={() => {
                update(api.id, {
                  resultMappings: [
                    ...(api.resultMappings ?? []),
                    { field: '', variable: '' },
                  ],
                })
              }}
            >
              添加字段映射
            </Button>
          </div>

          <Typography.Text type="secondary">
            返回值需为 JSON，必带 code、msg；code 为 0 或 200
            视为成功，否则展示 msg 作为错误原因。
          </Typography.Text>

          <div className="lnp-api__assign">
            <Typography.Text type="secondary">
              进入时自动执行
            </Typography.Text>
            <Switch
              checked={api.autoRun === true}
              onChange={(checked) => {
                update(api.id, { autoRun: checked })
              }}
            />
          </div>

          <Typography.Text type="secondary">查询参数</Typography.Text>
          <KeyValueEditor
            entries={api.params}
            keyPlaceholder="参数名"
            valuePlaceholder="值，支持 {{变量}}"
            addLabel="添加参数"
            onChange={(params) => {
              update(api.id, { params })
            }}
          />

          {api.method !== 'GET' && api.method !== 'DELETE' ? (
            <Input.TextArea
              value={api.body ?? ''}
              placeholder={
                '请求体 JSON（可选），支持 {{变量}}，例如 {"id":"{{id}}"}'
              }
              autoSize={{ minRows: 2, maxRows: 4 }}
              onChange={(event) => {
                update(api.id, { body: event.target.value })
              }}
            />
          ) : null}
        </div>
      ))}

      <Button
        onClick={() => {
          onChange([
            ...apis,
            {
              id: createId(),
              name: '',
              method: 'GET',
              url: '',
              params: [],
            },
          ])
        }}
      >
        添加接口
      </Button>
    </div>
  )
}

function RootSettings({ node, onChange }: SettingsProps<RootProps>) {
  const {
    direction,
    gap,
    background,
    width,
    widthUnit,
    height,
    heightUnit,
    alignItems,
    justifyContent,
    overflowX,
    overflowY,
    params,
    variables,
    apis,
  } = node.props

  return (
    <div className="lnp-settings__root">
      <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
        <Field title="布局方向">
        <Segmented
          block
          options={DIRECTION_OPTIONS}
          value={direction}
          onChange={(value) => {
            if (isFlexDirection(value)) {
              onChange({ direction: value })
            }
          }}
        />
      </Field>

      <Field title="间距 gap">
        <InputNumber
          min={0}
          max={48}
          step={4}
          value={gap}
          style={{ width: '100%' }}
          onChange={(value) => {
            onChange({ gap: toNonNegativeNumber(value, defaultProps.gap) })
          }}
        />
      </Field>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        尺寸
      </Divider>

      <div className="lnp-settings__row">
        <Field title="宽度">
          <SizeInput
            value={width}
            unit={widthUnit}
            max={2000}
            onChange={(next, unit) => {
              onChange({ width: next, widthUnit: unit })
            }}
          />
        </Field>

        <Field title="高度">
          <SizeInput
            value={height}
            unit={heightUnit}
            max={2000}
            onChange={(next, unit) => {
              onChange({ height: next, heightUnit: unit })
            }}
          />
        </Field>
      </div>

      <div className="lnp-settings__row">
        <Field title="横向溢出 overflow-x">
          <Select<OverflowValue>
            allowClear
            placeholder="默认"
            value={overflowX}
            options={OVERFLOW_OPTIONS}
            popupMatchSelectWidth={false}
            style={{ width: '100%' }}
            getPopupContainer={getFieldPopupContainer}
            onChange={(value) => {
              onChange({ overflowX: value })
            }}
          />
        </Field>

        <Field title="纵向溢出 overflow-y">
          <Select<OverflowValue>
            allowClear
            placeholder="默认"
            value={overflowY}
            options={OVERFLOW_OPTIONS}
            popupMatchSelectWidth={false}
            style={{ width: '100%' }}
            getPopupContainer={getFieldPopupContainer}
            onChange={(value) => {
              onChange({ overflowY: value })
            }}
          />
        </Field>
      </div>

      <Typography.Text type="secondary">
        内容超出容器时可选择滚动、隐藏或裁剪；纵向滚动通常需要先设置高度。
      </Typography.Text>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        对齐
      </Divider>

      <div className="lnp-settings__row">
        <Field title="主轴对齐">
          <Select<FlexJustify>
            allowClear
            placeholder="默认"
            value={justifyContent}
            options={JUSTIFY_OPTIONS}
            popupMatchSelectWidth={false}
            style={{ width: '100%' }}
            getPopupContainer={getFieldPopupContainer}
            onChange={(value) => {
              onChange({ justifyContent: value })
            }}
          />
        </Field>

        <Field title="交叉轴对齐">
          <Select<FlexAlign>
            allowClear
            placeholder="默认"
            value={alignItems}
            options={ALIGN_OPTIONS}
            popupMatchSelectWidth={false}
            style={{ width: '100%' }}
            getPopupContainer={getFieldPopupContainer}
            onChange={(value) => {
              onChange({ alignItems: value })
            }}
          />
        </Field>
      </div>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        外观
      </Divider>

      <Field title="背景色">
        <ColorField
          value={background}
          onChange={(value) => {
            onChange({ background: value })
          }}
        />
      </Field>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        参数
      </Divider>

      <Typography.Text type="secondary">
        可由使用方通过 LayoutPanel 的 params 覆盖默认值；在文字 / 接口中用{' '}
        {'{{名称}}'} 引用。
      </Typography.Text>

      <KeyValueEditor
        entries={params}
        keyPlaceholder="参数名"
        valuePlaceholder="默认值"
        addLabel="添加参数"
        onChange={(next) => {
          onChange({ params: next })
        }}
      />

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        变量
      </Divider>

      <KeyValueEditor
        entries={variables}
        keyPlaceholder="变量名"
        valuePlaceholder="变量值"
        addLabel="添加变量"
        onChange={(next) => {
          onChange({ variables: next })
        }}
      />

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        接口
      </Divider>

      <Typography.Text type="secondary">
        在子组件「交互 → 点击触发接口」中选择；预览中点击组件时调用。勾选「进入时自动执行」的接口会在进入预览时自动调用一次。
      </Typography.Text>

        <ApiEditor
          apis={apis}
          variables={variables}
          onChange={(next) => {
            onChange({ apis: next })
          }}
        />
      </Space>
    </div>
  )
}

export const rootDefinition: LayoutNodeDefinition<RootProps> = {
  type: 'root',
  label: '根布局',
  canHaveChildren: true,
  resizable: 'both',
  defaultProps,
  style: (node) => buildContainerStyle(node.props),
  render: ({ node, children, preview }) => (
    <>
      {children}
      {node.children.length === 0 && !preview ? (
        <div className="lnp-node__empty">
          空容器 · 点击右上角 + 添加子节点
        </div>
      ) : null}
    </>
  ),
  Settings: RootSettings,
  normalizeProps: (raw) => ({
    direction: isFlexDirection(raw.direction)
      ? raw.direction
      : defaultProps.direction,
    gap: toNonNegativeNumber(raw.gap, defaultProps.gap),
    background: toOptionalString(raw.background),
    width: toOptionalNumber(raw.width),
    widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
    height: toOptionalNumber(raw.height),
    heightUnit: isSizeUnit(raw.heightUnit) ? raw.heightUnit : undefined,
    alignItems: isFlexAlign(raw.alignItems) ? raw.alignItems : undefined,
    justifyContent: isFlexJustify(raw.justifyContent)
      ? raw.justifyContent
      : undefined,
    overflowX: isOverflowValue(raw.overflowX) ? raw.overflowX : undefined,
    overflowY: isOverflowValue(raw.overflowY) ? raw.overflowY : undefined,
    params: normalizeEntries(raw.params),
    variables: normalizeEntries(raw.variables),
    apis: normalizeApis(raw.apis),
  }),
  dropOrientation: (node) =>
    node.props.direction === 'row' ? 'horizontal' : 'vertical',
}
