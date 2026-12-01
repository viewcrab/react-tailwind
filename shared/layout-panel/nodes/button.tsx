import { Button, Input, Select, Space, Typography } from 'antd'
import { useState } from 'react'
import type { MouseEvent } from 'react'

import {
  Field,
  getFieldPopupContainer,
  SizeInput,
} from '../components/Fields'
import { interpolate } from '../expression'
import type { VariableScope } from '../expression'
import { toApiNames, toOptionalNumber } from '../normalize'
import { formatSize, isSizeUnit } from '../size'
import type {
  ButtonProps,
  ButtonType,
  LayoutNode,
  LayoutNodeDefinition,
  SettingsProps,
  TriggerApisHandler,
} from '../types'

const BUTTON_TYPE_OPTIONS: { label: string; value: ButtonType }[] = [
  { label: '主要 primary', value: 'primary' },
  { label: '默认 default', value: 'default' },
  { label: '虚线 dashed', value: 'dashed' },
  { label: '链接 link', value: 'link' },
  { label: '文字 text', value: 'text' },
]

const defaultProps: ButtonProps = {
  text: '按钮',
  buttonType: 'primary',
}

function isButtonType(value: unknown): value is ButtonType {
  return (
    value === 'primary' ||
    value === 'default' ||
    value === 'dashed' ||
    value === 'link' ||
    value === 'text'
  )
}

function ButtonNode({
  node,
  scope,
  onTriggerApis,
}: {
  node: LayoutNode<ButtonProps>
  scope?: VariableScope
  onTriggerApis?: TriggerApisHandler
}) {
  const { text, buttonType = 'primary' } = node.props
  const apiNames = toApiNames(node.props.onClickApis)
  const [loading, setLoading] = useState(false)
  const label = interpolate(typeof text === 'string' ? text : '', scope)

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    // 避免冒泡到预览层的父节点点击绑定
    event.stopPropagation()
    if (!onTriggerApis || apiNames.length === 0) {
      return
    }

    setLoading(true)
    const result = onTriggerApis(apiNames)
    void Promise.resolve(result).finally(() => {
      setLoading(false)
    })
  }

  return (
    <Button
      type={buttonType}
      loading={loading}
      autoInsertSpace={false}
      style={{
        width: node.props.width === undefined ? undefined : '100%',
        height: node.props.height === undefined ? undefined : '100%',
        fontSize: formatSize(node.props.fontSize, node.props.fontSizeUnit),
      }}
      onClick={handleClick}
    >
      {label}
    </Button>
  )
}

function ButtonSettings({
  node,
  onChange,
  apis = [],
}: SettingsProps<ButtonProps>) {
  const {
    text,
    buttonType,
    fontSize,
    fontSizeUnit,
    width,
    widthUnit,
    height,
    heightUnit,
    onClickApis,
  } = node.props

  return (
    <Space orientation="vertical" size="middle" style={{ width: '100%' }}>
      <Field title="按钮文字">
        <Input
          value={text ?? ''}
          placeholder="按钮"
          onChange={(event) => {
            onChange({ text: event.target.value })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        文字支持 {'{{变量}}'} 插值。
      </Typography.Text>

      <Field title="按钮类型">
        <Select<ButtonType>
          value={buttonType ?? 'primary'}
          options={BUTTON_TYPE_OPTIONS}
          style={{ width: '100%' }}
          getPopupContainer={getFieldPopupContainer}
          onChange={(value) => {
            onChange({ buttonType: value })
          }}
        />
      </Field>

      <Field title="文字大小">
        <SizeInput
          value={fontSize}
          unit={fontSizeUnit}
          placeholder="默认"
          max={200}
          step={1}
          onChange={(next, unit) => {
            onChange({ fontSize: next, fontSizeUnit: unit })
          }}
        />
      </Field>

      <div className="lnp-settings__row">
        <Field title="宽度">
          <SizeInput
            value={width}
            unit={widthUnit}
            placeholder="自适应"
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
            placeholder="自适应"
            max={2000}
            onChange={(next, unit) => {
              onChange({ height: next, heightUnit: unit })
            }}
          />
        </Field>
      </div>

      <Field title="点击调用接口">
        <Select<string[]>
          mode="multiple"
          allowClear
          maxTagCount="responsive"
          disabled={apis.length === 0}
          placeholder={apis.length > 0 ? '不触发' : '根布局未定义接口'}
          value={onClickApis ?? []}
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
              onClickApis: value.length > 0 ? value : undefined,
            })
          }}
        />
      </Field>

      <Typography.Text type="secondary">
        可多选；预览中点击按钮时依次调用，所有请求结束前按钮显示 loading。
      </Typography.Text>
    </Space>
  )
}

export const buttonDefinition: LayoutNodeDefinition<ButtonProps> = {
  type: 'button',
  label: '按钮',
  canHaveChildren: false,
  // 按钮自身处理点击与 loading，预览层不再重复绑定点击
  clickBinding: false,
  resizable: 'both',
  defaultProps,
  style: (node) => ({
    display: 'inline-flex',
    minWidth: 0,
    minHeight: 0,
    width: formatSize(node.props.width, node.props.widthUnit),
    height: formatSize(node.props.height, node.props.heightUnit),
    flex: '0 0 auto',
  }),
  render: ({ node, scope, onTriggerApis }) => (
    <ButtonNode node={node} scope={scope} onTriggerApis={onTriggerApis} />
  ),
  Settings: ButtonSettings,
  normalizeProps: (raw) => {
    const onClickApis = toApiNames(raw.onClickApis)
    return {
      text: typeof raw.text === 'string' ? raw.text : '按钮',
      buttonType: isButtonType(raw.buttonType) ? raw.buttonType : 'primary',
      fontSize: toOptionalNumber(raw.fontSize),
      fontSizeUnit: isSizeUnit(raw.fontSizeUnit) ? raw.fontSizeUnit : undefined,
      width: toOptionalNumber(raw.width),
      widthUnit: isSizeUnit(raw.widthUnit) ? raw.widthUnit : undefined,
      height: toOptionalNumber(raw.height),
      heightUnit: isSizeUnit(raw.heightUnit) ? raw.heightUnit : undefined,
      onClickApis: onClickApis.length > 0 ? onClickApis : undefined,
    }
  },
}
