import {
  AutoComplete,
  DatePicker,
  Divider,
  Input,
  InputNumber,
  Select,
  Space,
  Switch,
  Typography,
} from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import { useEffect, useMemo, useRef, useState } from 'react'

import {
  Field,
  getFieldPopupContainer,
  SizeInput,
} from '../components/Fields'
import type { VariableScope } from '../expression'
import {
  toApiNames,
  toOptionalInteger,
  toOptionalNumber,
  toOptionalString,
} from '../normalize'
import { formatSize, isSizeUnit } from '../size'
import type {
  DatePickerProps,
  DatePickerType,
  LayoutNode,
  LayoutNodeDefinition,
  SchemaField,
  SettingsProps,
  TriggerApisHandler,
} from '../types'

const { RangePicker } = DatePicker

const DATE_FORMAT = 'YYYY-MM-DD'
const DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'
const DEFAULT_START_TIME = '00:00:00'
const DEFAULT_END_TIME = '23:59:59'
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/
const RANGE_PLACEHOLDER: [string, string] = ['开始日期', '结束日期']

const DATE_PICKER_TYPE_OPTIONS: { label: string; value: DatePickerType }[] = [
  { label: '日期 date', value: 'date' },
  { label: '日期时间 datetime', value: 'datetime' },
  { label: '日期区间 dateRange', value: 'dateRange' },
  { label: '日期时间区间 datetimeRange', value: 'datetimeRange' },
]

const defaultProps: DatePickerProps = {
  pickerType: 'date',
  required: false,
}

export function isDatePickerType(value: unknown): value is DatePickerType {
  return (
    value === 'date' ||
    value === 'datetime' ||
    value === 'dateRange' ||
    value === 'datetimeRange'
  )
}

export function isRangeType(value: DatePickerType): boolean {
  return value === 'dateRange' || value === 'datetimeRange'
}

/** 校验 HH:mm / HH:mm:ss；无效时回退到 fallback（HH:mm:ss） */
export function normalizeTimeString(
  value: unknown,
  fallback: string,
): string {
  if (typeof value !== 'string') {
    return fallback
  }
  const trimmed = value.trim()
  if (!TIME_PATTERN.test(trimmed)) {
    return fallback
  }
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed
}

/** 把 HH:mm:ss 时间部分应用到某一天（毫秒归零） */
export function applyTime(day: Dayjs, time: string): Dayjs {
  const [hour = 0, minute = 0, second = 0] = time.split(':').map(Number)
  return day.hour(hour).minute(minute).second(second).millisecond(0)
}

export function parseDateValue(value: string | undefined): Dayjs | null {
  if (!value) {
    return null
  }
  // 'YYYY-MM-DD HH:mm:ss' 在部分浏览器中解析不稳定，转成 ISO 分隔符后再解析
  const parsed = dayjs(value.replace(' ', 'T'))
  return parsed.isValid() ? parsed : null
}

/** 单个日期固定补 00:00:00；日期时间保留用户选择的时间 */
export function normalizeSingleDateValue(
  value: Dayjs | null,
  isDatetime: boolean,
): Dayjs | null {
  if (!value) {
    return null
  }
  return isDatetime ? value : applyTime(value, '00:00:00')
}

export interface DateRangeValue {
  start: Dayjs
  end: Dayjs
}

/**
 * 根据天数偏移生成默认区间：
 * [-1, 1] 表示昨天到明天，[0, 0] 表示今天。
 * 两个偏移都未设置时返回 null（不自动填充）。
 */
export function createDefaultRange(
  startOffset: number | undefined,
  endOffset: number | undefined,
  startTime: string,
  endTime: string,
): DateRangeValue | null {
  if (startOffset === undefined && endOffset === undefined) {
    return null
  }
  const today = dayjs()
  return {
    start: applyTime(today.add(startOffset ?? 0, 'day'), startTime),
    end: applyTime(today.add(endOffset ?? 0, 'day'), endTime),
  }
}

interface NodeRuntimeProps {
  node: LayoutNode<DatePickerProps>
  scope?: VariableScope
  onParamChange?: (name: string, value: string) => void
  onTriggerApis?: TriggerApisHandler
}

function SingleDatePickerNode({
  node,
  scope,
  onParamChange,
  onTriggerApis,
}: NodeRuntimeProps) {
  const props = node.props
  const isDatetime = props.pickerType === 'datetime'
  const displayFormat = isDatetime ? DATETIME_FORMAT : DATE_FORMAT
  const name = typeof props.binding === 'string' ? props.binding : ''
  const externalValue = name ? (scope?.[name] ?? '') : ''
  const apis = toApiNames(props.onChangeApis)

  /** 绑定值统一为 YYYY-MM-DD HH:mm:ss；单个日期固定补 00:00:00 */
  const normalizeValue = (value: Dayjs | null): Dayjs | null =>
    normalizeSingleDateValue(value, isDatetime)

  const [draft, setDraft] = useState<Dayjs | null>(() =>
    normalizeValue(parseDateValue(externalValue)),
  )
  const lastTriggeredRef = useRef('')

  // 外部值（接口赋值 / 其他输入 / 参数变化）同步到选择器
  useEffect(() => {
    setDraft(normalizeValue(parseDateValue(externalValue)))
    // normalizeValue 随 isDatetime 变化，isDatetime 已在依赖里
  }, [externalValue, isDatetime])

  const handleChange = (value: Dayjs | null) => {
    // 必填时不接受清除
    if (!value && props.required) {
      return
    }

    const normalized = normalizeValue(value)
    setDraft(normalized)
    if (!name) {
      return
    }

    const text = normalized ? normalized.format(DATETIME_FORMAT) : ''
    onParamChange?.(name, text)

    if (
      apis.length === 0 ||
      !onTriggerApis ||
      lastTriggeredRef.current === text
    ) {
      return
    }
    lastTriggeredRef.current = text
    onTriggerApis(apis, { [name]: text })
  }

  return (
    <DatePicker
      className="lnp-date-picker"
      picker="date"
      value={draft}
      format={displayFormat}
      showTime={isDatetime ? { format: 'HH:mm:ss' } : false}
      allowClear={!props.required}
      placeholder={
        props.placeholder ?? (isDatetime ? '请选择日期时间' : '请选择日期')
      }
      onChange={handleChange}
    />
  )
}

interface RangeNodeRuntimeProps extends NodeRuntimeProps {
  preview?: boolean
}

function RangeDatePickerNode({
  node,
  scope,
  preview,
  onParamChange,
  onTriggerApis,
}: RangeNodeRuntimeProps) {
  const props = node.props
  const isDatetime = props.pickerType === 'datetimeRange'
  const format = isDatetime ? DATETIME_FORMAT : DATE_FORMAT
  const startName =
    typeof props.startBinding === 'string' ? props.startBinding : ''
  const endName = typeof props.endBinding === 'string' ? props.endBinding : ''
  const startTime = normalizeTimeString(props.startTime, DEFAULT_START_TIME)
  const endTime = normalizeTimeString(props.endTime, DEFAULT_END_TIME)
  const apis = toApiNames(props.onChangeApis)
  const required = props.required === true

  const externalStart = startName ? (scope?.[startName] ?? '') : ''
  const externalEnd = endName ? (scope?.[endName] ?? '') : ''

  const defaultRange = useMemo(
    () =>
      createDefaultRange(
        props.defaultRangeStart,
        props.defaultRangeEnd,
        startTime,
        endTime,
      ),
    [props.defaultRangeStart, props.defaultRangeEnd, startTime, endTime],
  )

  /** 日期区间固定使用开始 / 结束时间；日期时间区间保留用户选择的时间 */
  const coerceBoundary = (day: Dayjs, edge: 'start' | 'end'): Dayjs =>
    isDatetime
      ? day
      : applyTime(day, edge === 'start' ? startTime : endTime)

  const [draft, setDraft] = useState<[Dayjs, Dayjs] | null>(() => {
    const start = parseDateValue(externalStart)
    const end = parseDateValue(externalEnd)
    if (start && end) {
      return [coerceBoundary(start, 'start'), coerceBoundary(end, 'end')]
    }
    if (defaultRange) {
      return [
        start ? coerceBoundary(start, 'start') : defaultRange.start,
        end ? coerceBoundary(end, 'end') : defaultRange.end,
      ]
    }
    return null
  })

  // 外部值同步；两端都有效时才覆盖，避免清除后被默认值回填
  useEffect(() => {
    if (!startName && !endName) {
      return
    }
    const start = parseDateValue(externalStart)
    const end = parseDateValue(externalEnd)
    if (!start || !end) {
      return
    }
    setDraft([
      isDatetime ? start : applyTime(start, startTime),
      isDatetime ? end : applyTime(end, endTime),
    ])
  }, [
    externalStart,
    externalEnd,
    startName,
    endName,
    isDatetime,
    startTime,
    endTime,
  ])

  // 预览中把默认区间写入运行时参数，保证接口能直接拿到默认值
  const onParamChangeRef = useRef(onParamChange)
  const appliedDefaultsRef = useRef(false)

  useEffect(() => {
    onParamChangeRef.current = onParamChange
  })

  useEffect(() => {
    if (!preview || !defaultRange || appliedDefaultsRef.current) {
      return
    }
    appliedDefaultsRef.current = true

    const change = onParamChangeRef.current
    if (!change) {
      return
    }
    if (startName && !externalStart) {
      change(startName, defaultRange.start.format(DATETIME_FORMAT))
    }
    if (endName && !externalEnd) {
      change(endName, defaultRange.end.format(DATETIME_FORMAT))
    }
  }, [
    preview,
    defaultRange,
    startName,
    endName,
    externalStart,
    externalEnd,
  ])

  const emit = (values: [Dayjs, Dayjs] | null) => {
    if (!values && required) {
      return
    }

    if (!values) {
      setDraft(null)
      const patch: VariableScope = {}
      if (startName) {
        onParamChange?.(startName, '')
        patch[startName] = ''
      }
      if (endName) {
        onParamChange?.(endName, '')
        patch[endName] = ''
      }
      if (apis.length > 0 && onTriggerApis) {
        onTriggerApis(apis, patch)
      }
      return
    }

    const start = coerceBoundary(values[0], 'start')
    const end = coerceBoundary(values[1], 'end')
    setDraft([start, end])

    const patch: VariableScope = {}
    if (startName) {
      const text = start.format(DATETIME_FORMAT)
      onParamChange?.(startName, text)
      patch[startName] = text
    }
    if (endName) {
      const text = end.format(DATETIME_FORMAT)
      onParamChange?.(endName, text)
      patch[endName] = text
    }

    if (apis.length > 0 && onTriggerApis) {
      onTriggerApis(apis, patch)
    }
  }

  return (
    <RangePicker
      className="lnp-date-picker"
      value={draft}
      format={format}
      showTime={isDatetime ? { format: 'HH:mm:ss' } : false}
      allowClear={!required}
      placeholder={RANGE_PLACEHOLDER}
      onChange={(dates) => {
        if (!dates) {
          emit(null)
          return
        }
        // 区间选择过程中会短暂只有一端，等两端都确定后再写回
        if (!dates[0] || !dates[1]) {
          return
        }
        emit([dates[0], dates[1]])
      }}
    />
  )
}

function BindingField({
  title,
  value,
  params,
  onChange,
}: {
  title: string
  value: string | undefined
  params: SchemaField[]
  onChange: (value: string | undefined) => void
}) {
  return (
    <Field title={title}>
      <AutoComplete
        value={value ?? ''}
        options={params
          .filter((param) => param.key.length > 0)
          .map((param) => ({ value: param.key }))}
        placeholder="选择或输入参数名"
        style={{ width: '100%' }}
        getPopupContainer={getFieldPopupContainer}
        onChange={(next) => {
          onChange(toOptionalString(next.trim()))
        }}
      />
    </Field>
  )
}

function DatePickerSettings({
  node,
  onChange,
  params = [],
  apis = [],
}: SettingsProps<DatePickerProps>) {
  const {
    pickerType = 'date',
    binding,
    startBinding,
    endBinding,
    defaultRangeStart,
    defaultRangeEnd,
    startTime,
    endTime,
    required,
    width,
    widthUnit,
    placeholder,
    onChangeApis,
  } = node.props
  const range = isRangeType(pickerType)

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Field title="类型">
        <Select<DatePickerType>
          value={pickerType}
          options={DATE_PICKER_TYPE_OPTIONS}
          style={{ width: '100%' }}
          getPopupContainer={getFieldPopupContainer}
          onChange={(value) => {
            onChange({ pickerType: value })
          }}
        />
      </Field>

      {range ? (
        <>
          <BindingField
            title="绑定开始参数"
            value={startBinding}
            params={params}
            onChange={(value) => {
              onChange({ startBinding: value })
            }}
          />
          <BindingField
            title="绑定结束参数"
            value={endBinding}
            params={params}
            onChange={(value) => {
              onChange({ endBinding: value })
            }}
          />
        </>
      ) : (
        <BindingField
          title="绑定根参数"
          value={binding}
          params={params}
          onChange={(value) => {
            onChange({ binding: value })
          }}
        />
      )}

      <Field title="是否必填">
        <Switch
          checked={required === true}
          onChange={(checked) => {
            onChange({ required: checked })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        必填时不允许清除已选日期。
      </Typography.Text>

      {range ? (
        <>
          <Divider titlePlacement="left" plain style={{ margin: 0 }}>
            默认区间
          </Divider>

          <div className="lnp-settings__row">
            <Field title="开始偏移（天）">
              <InputNumber
                precision={0}
                step={1}
                value={defaultRangeStart ?? null}
                placeholder="不填充"
                style={{ width: '100%' }}
                onChange={(value) => {
                  onChange({ defaultRangeStart: toOptionalInteger(value) })
                }}
              />
            </Field>

            <Field title="结束偏移（天）">
              <InputNumber
                precision={0}
                step={1}
                value={defaultRangeEnd ?? null}
                placeholder="不填充"
                style={{ width: '100%' }}
                onChange={(value) => {
                  onChange({ defaultRangeEnd: toOptionalInteger(value) })
                }}
              />
            </Field>
          </div>

          <Typography.Text type="secondary">
            [-1, 1] 表示昨天到明天，[0, 0] 表示今天；留空则不自动填充。
          </Typography.Text>

          <div className="lnp-settings__row">
            <Field title="开始时间">
              <Input
                value={startTime ?? ''}
                placeholder="00:00:00"
                maxLength={8}
                onChange={(event) => {
                  onChange({ startTime: toOptionalString(event.target.value) })
                }}
              />
            </Field>

            <Field title="结束时间">
              <Input
                value={endTime ?? ''}
                placeholder="23:59:59"
                maxLength={8}
                onChange={(event) => {
                  onChange({ endTime: toOptionalString(event.target.value) })
                }}
              />
            </Field>
          </div>

          <Typography.Text type="secondary">
            日期区间写入参数时，开始日期补开始时间、结束日期补结束时间；留空默认
            00:00:00 / 23:59:59。
          </Typography.Text>
        </>
      ) : null}

      {!range ? (
        <Field title="占位文字">
          <Input
            value={placeholder ?? ''}
            placeholder={
              pickerType === 'datetime' ? '请选择日期时间' : '请选择日期'
            }
            onChange={(event) => {
              onChange({
                placeholder: toOptionalString(event.target.value),
              })
            }}
          />
        </Field>
      ) : null}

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
        选中日期后写回参数，并依次调用所选接口（预览中生效）。
      </Typography.Text>
    </Space>
  )
}

export const datePickerDefinition: LayoutNodeDefinition<DatePickerProps> = {
  type: 'datePicker',
  label: '日期选择器',
  canHaveChildren: false,
  resizable: 'width',
  defaultProps,
  style: (node) => ({
    display: 'flex',
    minWidth: 0,
    width: formatSize(node.props.width, node.props.widthUnit),
    flex: node.props.width === undefined ? '1 1 auto' : '0 0 auto',
  }),
  render: ({ node, scope, preview, onParamChange, onTriggerApis }) =>
    isRangeType(node.props.pickerType) ? (
      <RangeDatePickerNode
        node={node}
        scope={scope}
        preview={preview}
        onParamChange={onParamChange}
        onTriggerApis={onTriggerApis}
      />
    ) : (
      <SingleDatePickerNode
        node={node}
        scope={scope}
        onParamChange={onParamChange}
        onTriggerApis={onTriggerApis}
      />
    ),
  Settings: DatePickerSettings,
  normalizeProps: (raw) => {
    const pickerType = isDatePickerType(raw.pickerType)
      ? raw.pickerType
      : defaultProps.pickerType
    const range = isRangeType(pickerType)
    const onChangeApis = toApiNames(raw.onChangeApis)

    return {
      pickerType,
      binding: range ? undefined : toOptionalString(raw.binding),
      startBinding: range ? toOptionalString(raw.startBinding) : undefined,
      endBinding: range ? toOptionalString(raw.endBinding) : undefined,
      defaultRangeStart: range
        ? toOptionalInteger(raw.defaultRangeStart)
        : undefined,
      defaultRangeEnd: range
        ? toOptionalInteger(raw.defaultRangeEnd)
        : undefined,
      startTime: range ? toOptionalString(raw.startTime) : undefined,
      endTime: range ? toOptionalString(raw.endTime) : undefined,
      required: raw.required === true,
      width: toOptionalNumber(raw.width),
      widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
      placeholder: toOptionalString(raw.placeholder),
      onChangeApis: onChangeApis.length > 0 ? onChangeApis : undefined,
    }
  },
}
