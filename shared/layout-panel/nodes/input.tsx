import {
  AutoComplete,
  Input,
  InputNumber,
  Select,
  Space,
  Typography,
} from 'antd'
import { useEffect, useState } from 'react'

import { Field, getFieldPopupContainer } from '../components/Fields'
import type { VariableScope } from '../expression'
import { toOptionalNumber, toOptionalString } from '../normalize'
import type {
  InputProps,
  InputType,
  LayoutNode,
  LayoutNodeDefinition,
  SettingsProps,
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
}: {
  node: LayoutNode<InputProps>
  scope?: VariableScope
  onParamChange?: (name: string, value: string) => void
}) {
  const { binding, placeholder, inputType = 'text' } = node.props
  const boundName = typeof binding === 'string' ? binding : ''
  const externalValue = boundName ? (scope?.[boundName] ?? '') : ''

  const [draft, setDraft] = useState(externalValue)

  // 外部值（API 赋值 / 其他输入框 / 参数变化）同步到输入框
  useEffect(() => {
    setDraft(externalValue)
  }, [externalValue])

  const commit = () => {
    // 去除前后空格后再写回，避免用户输入 " a b " 时过早裁剪中间空格
    const next = draft.trim()
    setDraft(next)
    if (boundName) {
      onParamChange?.(boundName, next)
    }
  }

  return (
    <input
      className="lnp-input"
      type={inputType}
      value={draft}
      placeholder={placeholder ?? ''}
      onChange={(event) => {
        setDraft(event.target.value)
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault()
          event.currentTarget.blur()
        }
      }}
    />
  )
}

function InputSettings({
  node,
  onChange,
  params = [],
}: SettingsProps<InputProps>) {
  const { binding, placeholder, inputType, width } = node.props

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

      <Typography.Text type="secondary">
        失焦 / 回车时去除前后空格，并写回绑定的根参数；留空则为本地输入。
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

      <Field title="宽度（px）">
        <InputNumber
          min={0}
          max={2000}
          step={10}
          value={width ?? null}
          placeholder="自动"
          style={{ width: '100%' }}
          onChange={(value) => {
            onChange({ width: toOptionalNumber(value) })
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
  defaultProps,
  style: (node) => ({
    display: 'flex',
    minWidth: 0,
    width: node.props.width,
    flex: node.props.width === undefined ? '1 1 auto' : '0 0 auto',
  }),
  render: ({ node, scope, onParamChange }) => (
    <InputNode node={node} scope={scope} onParamChange={onParamChange} />
  ),
  Settings: InputSettings,
  normalizeProps: (raw) => ({
    binding: toOptionalString(raw.binding),
    placeholder:
      typeof raw.placeholder === 'string' ? raw.placeholder : '请输入',
    inputType: isInputType(raw.inputType) ? raw.inputType : 'text',
    width: toOptionalNumber(raw.width),
  }),
}
