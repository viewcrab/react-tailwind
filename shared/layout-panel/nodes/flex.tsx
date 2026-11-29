import {
  Divider,
  Input,
  InputNumber,
  Segmented,
  Select,
  Space,
  Typography,
} from 'antd'
import {
  ColorField,
  Field,
  getFieldPopupContainer,
} from '../components/Fields'
import { buildContainerStyle } from '../containerStyle'
import { interpolate } from '../expression'
import {
  isFlexAlign,
  isFlexDirection,
  isFlexJustify,
  toNonNegativeNumber,
  toOptionalNumber,
  toOptionalString,
} from '../normalize'
import {
  ALIGN_OPTIONS,
  DIRECTION_OPTIONS,
  JUSTIFY_OPTIONS,
} from '../options'
import type {
  FlexAlign,
  FlexJustify,
  FlexProps,
  LayoutNodeDefinition,
  SettingsProps,
} from '../types'

const { TextArea } = Input

const defaultProps: FlexProps = {
  direction: 'column',
  flex: 1,
  gap: 8,
}

/** 兼容旧的单个 onClickApi 字段 */
function normalizeOnClickApis(
  raw: Record<string, unknown>,
): string[] | undefined {
  const list = Array.isArray(raw.onClickApis)
    ? raw.onClickApis.filter(
        (item): item is string =>
          typeof item === 'string' && item.length > 0,
      )
    : []
  if (list.length > 0) {
    return list
  }

  const legacy = toOptionalString(raw.onClickApi)
  return legacy ? [legacy] : undefined
}

function FlexSettings({
  node,
  isRoot,
  onChange,
  apis = [],
}: SettingsProps<FlexProps>) {
  const {
    direction,
    flex,
    gap,
    background,
    text,
    textColor,
    fontSize,
    width,
    height,
    alignItems,
    justifyContent,
    onClickApis,
  } = node.props

  return (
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

      <div className="lnp-settings__row">
        <Field title="flex 数值">
          <InputNumber
            min={0}
            max={24}
            step={1}
            value={flex}
            disabled={isRoot}
            style={{ width: '100%' }}
            onChange={(value) => {
              onChange({ flex: toNonNegativeNumber(value, defaultProps.flex) })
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
      </div>

      <Typography.Text type="secondary">
        {isRoot
          ? '根节点不参与父级 flex 布局，flex 数值会被忽略。'
          : 'flex 数值对应 flex-grow：兄弟节点按数值比例分配剩余空间。'}
      </Typography.Text>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        尺寸
      </Divider>

      <div className="lnp-settings__row">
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

        <Field title="高度（px）">
          <InputNumber
            min={0}
            max={2000}
            step={10}
            value={height ?? null}
            placeholder="自动"
            style={{ width: '100%' }}
            onChange={(value) => {
              onChange({ height: toOptionalNumber(value) })
            }}
          />
        </Field>
      </div>

      <Typography.Text type="secondary">
        设置宽 / 高后，该方向的尺寸固定，flex 数值不再生效。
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
            onChange={(value) => {
              onChange({ justifyContent: value })
            }}
            getPopupContainer={getFieldPopupContainer}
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
            onChange={(value) => {
              onChange({ alignItems: value })
            }}
            getPopupContainer={getFieldPopupContainer}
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
        文字
      </Divider>

      <Field title="文字内容">
        <TextArea
          value={text ?? ''}
          placeholder="留空则不显示文字"
          autoSize={{ minRows: 2, maxRows: 4 }}
          onChange={(event) => {
            onChange({ text: toOptionalString(event.target.value) })
          }}
        />
      </Field>

      <Field title="文字颜色">
        <ColorField
          value={textColor}
          onChange={(value) => {
            onChange({ textColor: value })
          }}
        />
      </Field>

      <Field title="字号（px）">
        <InputNumber
          min={8}
          max={96}
          step={1}
          value={fontSize ?? null}
          placeholder="默认"
          style={{ width: '100%' }}
          onChange={(value) => {
            onChange({ fontSize: toOptionalNumber(value) })
          }}
        />
      </Field>

      <Divider titlePlacement="left" plain style={{ margin: 0 }}>
        交互
      </Divider>

      <Field title="点击触发接口">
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
        可多选；在预览中点击该组件时会依次调用所选接口。
      </Typography.Text>
    </Space>
  )
}

export const flexDefinition: LayoutNodeDefinition<FlexProps> = {
  type: 'flex',
  label: 'Flex 容器',
  canHaveChildren: true,
  resizable: 'both',
  defaultProps,
  style: (node, { isRoot, parent }) => {
    const { flex, width, height } = node.props
    const style = buildContainerStyle(node.props)

    if (!isRoot) {
      // 父级是 row 时主轴为宽度，column 时主轴为高度
      const parentDirection = parent ? parent.props.direction : undefined
      const parentIsRow = parentDirection === 'row'
      const mainSize = parentIsRow ? width : height
      style.flex =
        mainSize === undefined ? `${flex} 1 0%` : `0 0 ${mainSize}px`
    }

    return style
  },
  render: ({ node, children, preview, scope }) => {
    const { text, textColor, fontSize } = node.props
    const resolvedText = typeof text === 'string' ? interpolate(text, scope) : ''
    const hasText = resolvedText.length > 0

    return (
      <>
        {hasText ? (
          <span
            className="lnp-node__text"
            style={{ color: textColor, fontSize }}
          >
            {resolvedText}
          </span>
        ) : null}
        {children}
        {/* 预览时隐藏编辑器专用的空容器提示 */}
        {node.children.length === 0 && !hasText && !preview ? (
          <div className="lnp-node__empty">
            空容器 · 点击右上角 + 添加子节点
          </div>
        ) : null}
      </>
    )
  },
  Settings: FlexSettings,
  normalizeProps: (raw) => ({
    direction: isFlexDirection(raw.direction)
      ? raw.direction
      : defaultProps.direction,
    flex: toNonNegativeNumber(raw.flex, defaultProps.flex),
    gap: toNonNegativeNumber(raw.gap, defaultProps.gap),
    background: toOptionalString(raw.background),
    text: toOptionalString(raw.text),
    textColor: toOptionalString(raw.textColor),
    fontSize: toOptionalNumber(raw.fontSize),
    width: toOptionalNumber(raw.width),
    height: toOptionalNumber(raw.height),
    alignItems: isFlexAlign(raw.alignItems) ? raw.alignItems : undefined,
    justifyContent: isFlexJustify(raw.justifyContent)
      ? raw.justifyContent
      : undefined,
    onClickApis: normalizeOnClickApis(raw),
  }),
  dropOrientation: (node) =>
    node.props.direction === 'row' ? 'horizontal' : 'vertical',
}
