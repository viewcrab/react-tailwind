import {
  AutoComplete,
  Input,
  Select,
  Space,
  Typography,
} from 'antd'
import { useEffect, useRef, useState } from 'react'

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
  InputProps,
  InputType,
  LayoutNode,
  LayoutNodeDefinition,
  SettingsProps,
  TriggerApisHandler,
} from '../types'

const INPUT_TYPE_OPTIONS: { label: string; value: InputType }[] = [
  { label: '文本 text', value: 'text' },
  { label: '数字 number', value: 'number' },
  { label: '密码 password', value: 'password' },
]

const defaultProps: InputProps = {
  placeholder: '请输入',
  inputType: 'text',
}

function isInputType(value: unknown): value is InputType {
  return value === 'text' || value === 'number' || value === 'password'
}

function InputNode({
  node,
  scope,
  onParamChange,
  onTriggerApis,
}: {
  node: LayoutNode<InputProps>
  scope?: VariableScope
  onParamChange?: (name: string, value: string) => void
  onTriggerApis?: TriggerApisHandler
}) {
  const { binding, placeholder, inputType = 'text' } = node.props
  const triggerApis = toApiNames(node.props.onChangeApis)
  const boundName = typeof binding === 'string' ? binding : ''
  const externalValue = boundName ? (scope?.[boundName] ?? '') : ''

  const [draft, setDraft] = useState(externalValue)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const lastCommittedRef = useRef(externalValue)

  // 外部值（API 赋值 / 其他输入框 / 参数变化）同步到输入框
  useEffect(() => {
    setDraft(externalValue)
    lastCommittedRef.current = externalValue
  }, [externalValue])

  // 卸载时清理防抖定时器
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  const commitValue = (raw: string) => {
    // 去除前后空格后再写回，避免用户输入 " a b " 时过早裁剪中间空格
    const next = raw.trim()
    setDraft(next)
    if (!boundName) {
      return
    }

    onParamChange?.(boundName, next)

    if (triggerApis.length === 0 || !onTriggerApis) {
      return
    }
    if (lastCommittedRef.current === next) {
      return
    }
    lastCommittedRef.current = next
    // 带上本次新值，保证接口立即使用最新参数
    onTriggerApis(triggerApis, { [boundName]: next })
  }

  const commit = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    commitValue(draft)
  }

  const scheduleTrigger = (value: string) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      commitValue(value)
    }, 300)
  }

  const handleChange = (value: string) => {
    setDraft(value)
    if (boundName && triggerApis.length > 0 && onTriggerApis) {
      scheduleTrigger(value)
    }
  }

  return (
    <Input
      className="lnp-input"
      type={inputType}
      value={draft}
      placeholder={placeholder ?? ''}
      onChange={(event) => {
        handleChange(event.target.value)
      }}
      onBlur={commit}
      onPressEnter={commit}
    />
  )
}

function InputSettings({
  node,
  onChange,
  params = [],
  apis = [],
}: SettingsProps<InputProps>) {
  const { binding, placeholder, inputType, width, widthUnit, onChangeApis } =
    node.props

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
          onChange={(value) => {
            onChange({ binding: toOptionalString(value.trim()) })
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
        绑定参数后，停止输入 300ms 或失焦 / 回车时：去除前后空格 → 写回参数 →
        依次调用所选接口（预览中生效）。
      </Typography.Text>

      <Field title="占位文字">
        <Input
          value={placeholder ?? ''}
          placeholder="请输入"
          onChange={(event) => {
            onChange({ placeholder: event.target.value })
          }}
        />
      </Field>

      <Field title="输入类型">
        <Select<InputType>
          value={inputType ?? 'text'}
          options={INPUT_TYPE_OPTIONS}
          style={{ width: '100%' }}
          getPopupContainer={getFieldPopupContainer}
          onChange={(value) => {
            onChange({ inputType: value })
          }}
        />
      </Field>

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
    </Space>
  )
}

export const inputDefinition: LayoutNodeDefinition<InputProps> = {
  type: 'input',
  label: '输入框',
  canHaveChildren: false,
  resizable: 'width',
  defaultProps,
  style: (node) => ({
    display: 'flex',
    minWidth: 0,
    width: formatSize(node.props.width, node.props.widthUnit),
    flex: node.props.width === undefined ? '1 1 auto' : '0 0 auto',
  }),
  render: ({ node, scope, onParamChange, onTriggerApis }) => (
    <InputNode
      node={node}
      scope={scope}
      onParamChange={onParamChange}
      onTriggerApis={onTriggerApis}
    />
  ),
  Settings: InputSettings,
  normalizeProps: (raw) => {
    const onChangeApis = toApiNames(raw.onChangeApis)
    return {
      binding: toOptionalString(raw.binding),
      placeholder:
        typeof raw.placeholder === 'string' ? raw.placeholder : '请输入',
      inputType: isInputType(raw.inputType) ? raw.inputType : 'text',
      width: toOptionalNumber(raw.width),
      widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
      onChangeApis: onChangeApis.length > 0 ? onChangeApis : undefined,
    }
  },
}
