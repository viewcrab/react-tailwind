import {
  AutoComplete,
  Button,
  Input,
  Segmented,
  Select,
  Space,
  Switch,
  Typography,
} from 'antd'
import { useEffect, useState } from 'react'

import {
  Field,
  getFieldPopupContainer,
  SizeInput,
} from '../components/Fields'
import type { VariableScope } from '../expression'
import {
  toApiNames,
  toOptionalNumber,
  toOptionalString,
} from '../normalize'
import { formatSize, isSizeUnit } from '../size'
import type {
  LayoutNode,
  LayoutNodeDefinition,
  SelectOption,
  SelectOptionsSource,
  SelectProps,
  SettingsProps,
  TriggerApisHandler,
} from '../types'

const OPTIONS_SOURCE_OPTIONS: {
  label: string
  value: SelectOptionsSource
}[] = [
  { label: '静态选项', value: 'static' },
  { label: '绑定变量', value: 'variable' },
]

const defaultProps: SelectProps = {
  multiple: false,
  optionsSource: 'static',
  options: [],
  required: false,
  placeholder: '请选择',
}

function isOptionsSource(value: unknown): value is SelectOptionsSource {
  return value === 'static' || value === 'variable'
}

/** 把任意数组校正为 [{ label, value }]；value 为空的项会被丢弃 */
export function normalizeOptionList(raw: unknown): SelectOption[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const result: SelectOption[] = []
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) {
      continue
    }
    const record = item as Record<string, unknown>
    const value =
      typeof record.value === 'string'
        ? record.value
        : typeof record.value === 'number'
          ? String(record.value)
          : ''
    if (value.length === 0) {
      continue
    }

    const label =
      typeof record.label === 'string'
        ? record.label
        : typeof record.label === 'number'
          ? String(record.label)
          : ''
    result.push({ label: label.length > 0 ? label : value, value })
  }
  return result
}

/** 解析绑定变量中的 JSON 选项，格式不合法时返回空数组 */
export function parseOptionsJson(value: string | undefined): SelectOption[] {
  if (!value) {
    return []
  }
  try {
    return normalizeOptionList(JSON.parse(value))
  } catch {
    return []
  }
}

/**
 * 计算实际可用的选项：
 * 绑定变量且解析出有效选项时优先使用变量，否则回退到静态选项。
 */
export function resolveSelectOptions(
  props: Pick<SelectProps, 'optionsSource' | 'options' | 'optionsVariable'>,
  scope?: VariableScope,
): SelectOption[] {
  if (props.optionsSource === 'variable') {
    const name = props.optionsVariable ?? ''
    const fromVariable = parseOptionsJson(name ? scope?.[name] : undefined)
    if (fromVariable.length > 0) {
      return fromVariable
    }
  }
  return normalizeOptionList(props.options)
}

/** 把多选结果写回参数：多选用英文逗号拼接，单选取第一个值 */
export function serializeSelectValues(
  values: string[],
  multiple: boolean,
): string {
  return multiple ? values.join(',') : (values[0] ?? '')
}

/** 从参数值解析选中项：多选按英文逗号拆分 */
export function parseSelectValues(
  raw: string | undefined,
  multiple: boolean,
): string[] {
  if (!raw) {
    return []
  }
  if (!multiple) {
    return [raw]
  }
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

interface SelectNodeProps {
  node: LayoutNode<SelectProps>
  scope?: VariableScope
  onParamChange?: (name: string, value: string) => void
  onTriggerApis?: TriggerApisHandler
}

function SelectNode({
  node,
  scope,
  onParamChange,
  onTriggerApis,
}: SelectNodeProps) {
  const props = node.props
  const multiple = props.multiple === true
  const name = typeof props.binding === 'string' ? props.binding : ''
  const externalValue = name ? (scope?.[name] ?? '') : ''
  const apis = toApiNames(props.onChangeApis)
  const options = resolveSelectOptions(props, scope)

  const [draft, setDraft] = useState<string[]>(() =>
    parseSelectValues(externalValue, multiple),
  )

  // 外部值（接口赋值 / 其他组件 / 参数变化）同步到下拉框
  useEffect(() => {
    setDraft(parseSelectValues(externalValue, multiple))
  }, [externalValue, multiple])

  const handleChange = (value: string | string[] | undefined) => {
    const values = Array.isArray(value)
      ? value.filter((item) => item.length > 0)
      : typeof value === 'string' && value.length > 0
        ? [value]
        : []

    // 必填时不接受清除
    if (values.length === 0 && props.required) {
      return
    }

    setDraft(values)
    if (!name) {
      return
    }

    const text = serializeSelectValues(values, multiple)
    onParamChange?.(name, text)
    if (apis.length > 0 && onTriggerApis) {
      onTriggerApis(apis, { [name]: text })
    }
  }

  const shared = {
    className:
      props.height === undefined
        ? 'lnp-select'
        : 'lnp-select lnp-select--sized',
    options,
    allowClear: !props.required,
    placeholder: props.placeholder ?? '请选择',
    style: props.height === undefined ? undefined : { height: '100%' },
  }

  return multiple ? (
    <Select<string[]>
      {...shared}
      mode="multiple"
      maxTagCount="responsive"
      value={draft}
      onChange={handleChange}
    />
  ) : (
    <Select<string> {...shared} value={draft[0]} onChange={handleChange} />
  )
}

function OptionEditor({
  options,
  onChange,
}: {
  options: SelectOption[]
  onChange: (options: SelectOption[]) => void
}) {
  const update = (index: number, patch: Partial<SelectOption>) => {
    onChange(
      options.map((option, current) =>
        current === index ? { ...option, ...patch } : option,
      ),
    )
  }

  return (
    <div className="lnp-option-list">
      {options.length === 0 ? (
        <Typography.Text type="secondary">
          暂无选项，点击下方按钮添加。
        </Typography.Text>
      ) : null}

      {options.map((option, index) => (
        <div className="lnp-option-row" key={index}>
          <Input
            value={option.label}
            placeholder="显示文字"
            onChange={(event) => {
              update(index, { label: event.target.value })
            }}
          />
          <Input
            value={option.value}
            placeholder="值"
            onChange={(event) => {
              update(index, { value: event.target.value })
            }}
          />
          <Button
            danger
            type="text"
            onClick={() => {
              onChange(options.filter((_, current) => current !== index))
            }}
          >
            删除
          </Button>
        </div>
      ))}

      <Button
        block
        type="dashed"
        onClick={() => {
          onChange([...options, { label: '', value: '' }])
        }}
      >
        添加选项
      </Button>
    </div>
  )
}

function SelectSettings({
  node,
  onChange,
  params = [],
  variables = [],
  apis = [],
}: SettingsProps<SelectProps>) {
  const {
    binding,
    multiple,
    optionsSource = 'static',
    options = [],
    optionsVariable,
    required,
    placeholder,
    width,
    widthUnit,
    height,
    heightUnit,
    onChangeApis,
  } = node.props

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Field title="绑定根参数">
        <AutoComplete
          value={binding ?? ''}
          options={params
            .filter((param) => param.key.length > 0)
            .map((param) => ({ value: param.key }))}
          placeholder="选择或输入参数名"
          style={{ width: '100%' }}
          getPopupContainer={getFieldPopupContainer}
          onChange={(next) => {
            onChange({ binding: toOptionalString(next.trim()) })
          }}
        />
      </Field>

      <Field title="选项来源">
        <Segmented
          block
          options={OPTIONS_SOURCE_OPTIONS}
          value={optionsSource}
          onChange={(value) => {
            if (isOptionsSource(value)) {
              onChange({ optionsSource: value })
            }
          }}
        />
      </Field>

      {optionsSource === 'variable' ? (
        <>
          <Field title="绑定选项变量">
            <AutoComplete
              value={optionsVariable ?? ''}
              options={variables
                .filter((variable) => variable.key.length > 0)
                .map((variable) => ({ value: variable.key }))}
              placeholder="选择或输入变量名"
              style={{ width: '100%' }}
              getPopupContainer={getFieldPopupContainer}
              onChange={(next) => {
                onChange({ optionsVariable: toOptionalString(next.trim()) })
              }}
            />
          </Field>

          <Typography.Text type="secondary">
            变量值需为 JSON 数组：
            {'[{"label":"选项一","value":"1"}]'}
          </Typography.Text>
        </>
      ) : (
        <Field title="选项">
          <OptionEditor
            options={options}
            onChange={(next) => {
              onChange({ options: next })
            }}
          />
        </Field>
      )}

      <Field title="允许多选">
        <Switch
          checked={multiple === true}
          onChange={(checked) => {
            onChange({ multiple: checked })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        多选时参数值使用英文逗号拼接，例如 a,b。
      </Typography.Text>

      <Field title="是否必填">
        <Switch
          checked={required === true}
          onChange={(checked) => {
            onChange({ required: checked })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        必填时不允许清除已选项。
      </Typography.Text>

      <Field title="占位文字">
        <Input
          value={placeholder ?? ''}
          placeholder="请选择"
          onChange={(event) => {
            onChange({ placeholder: toOptionalString(event.target.value) })
          }}
        />
      </Field>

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

      <Field title="内容变化触发接口">
        <Select<string[]>
          mode="multiple"
          allowClear
          maxTagCount="responsive"
          disabled={apis.length === 0}
          placeholder={apis.length > 0 ? '不触发' : '根布局未定义接口'}
          value={onChangeApis ?? []}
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
            onChange({
              onChangeApis: value.length > 0 ? value : undefined,
            })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        选中选项后写回参数，并依次调用所选接口（预览中生效）。
      </Typography.Text>
    </Space>
  )
}

export const selectDefinition: LayoutNodeDefinition<SelectProps> = {
  type: 'select',
  label: '下拉框',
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
    <SelectNode
      node={node}
      scope={scope}
      onParamChange={onParamChange}
      onTriggerApis={onTriggerApis}
    />
  ),
  Settings: SelectSettings,
  normalizeProps: (raw) => {
    const onChangeApis = toApiNames(raw.onChangeApis)
    return {
      binding: toOptionalString(raw.binding),
      multiple: raw.multiple === true,
      optionsSource: isOptionsSource(raw.optionsSource)
        ? raw.optionsSource
        : defaultProps.optionsSource,
      options: normalizeOptionList(raw.options),
      optionsVariable: toOptionalString(raw.optionsVariable),
      required: raw.required === true,
      placeholder: toOptionalString(raw.placeholder),
      width: toOptionalNumber(raw.width),
      widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
      height: toOptionalNumber(raw.height),
      heightUnit: isSizeUnit(raw.heightUnit) ? raw.heightUnit : undefined,
      onChangeApis: onChangeApis.length > 0 ? onChangeApis : undefined,
    }
  },
}
