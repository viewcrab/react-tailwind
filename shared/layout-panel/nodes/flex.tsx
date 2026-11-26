import {
  Divider,
  Input,
  InputNumber,
  Segmented,
  Space,
  Typography,
} from 'antd'
import type { CSSProperties, ReactNode } from 'react'

import {
  parseColor,
  toHexColor,
  toRgbaString,
  type RgbaColor,
} from '../color'
import type {
  FlexAlign,
  FlexDirection,
  FlexJustify,
  FlexProps,
  LayoutNodeDefinition,
  SettingsProps,
} from '../types'

const { TextArea } = Input

const DIRECTION_OPTIONS: { label: string; value: FlexDirection }[] = [
  { label: '横向 row', value: 'row' },
  { label: '纵向 column', value: 'column' },
  { label: '无 none', value: 'none' },
]

const ALIGN_OPTIONS: { label: string; value: FlexAlign }[] = [
  { label: '起始 flex-start', value: 'flex-start' },
  { label: '居中 center', value: 'center' },
  { label: '末尾 flex-end', value: 'flex-end' },
  { label: '拉伸 stretch', value: 'stretch' },
  { label: '基线 baseline', value: 'baseline' },
]

const JUSTIFY_OPTIONS: { label: string; value: FlexJustify }[] = [
  { label: '起始 flex-start', value: 'flex-start' },
  { label: '居中 center', value: 'center' },
  { label: '末尾 flex-end', value: 'flex-end' },
  { label: '两端 space-between', value: 'space-between' },
  { label: '环绕 space-around', value: 'space-around' },
  { label: '均分 space-evenly', value: 'space-evenly' },
]

const defaultProps: FlexProps = {
  direction: 'column',
  flex: 1,
  gap: 8,
}

function toNonNegativeNumber(value: unknown, fallback: number): number {
  if (value === null || value === undefined || value === '') {
    return fallback
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

function toOptionalNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function isFlexDirection(value: unknown): value is FlexDirection {
  return value === 'row' || value === 'column' || value === 'none'
}

function isFlexAlign(value: unknown): value is FlexAlign {
  return (
    value === 'flex-start' ||
    value === 'center' ||
    value === 'flex-end' ||
    value === 'stretch' ||
    value === 'baseline'
  )
}

function isFlexJustify(value: unknown): value is FlexJustify {
  return (
    value === 'flex-start' ||
    value === 'center' ||
    value === 'flex-end' ||
    value === 'space-between' ||
    value === 'space-around' ||
    value === 'space-evenly'
  )
}

function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="lnp-settings__field">
      <Typography.Text strong>{title}</Typography.Text>
      {children}
    </div>
  )
}

/**
 * 原生 select：不依赖 antd 弹层，任何环境下都由浏览器渲染下拉，
 * 避免在抽屉 / 滚动容器中出现弹层定位异常。
 */
function NativeSelect<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T | undefined
  options: { label: string; value: T }[]
  onChange: (value: T | undefined) => void
}) {
  return (
    <select
      className="lnp-settings__select"
      value={value ?? ''}
      onChange={(event) => {
        const next = options.find(
          (option) => option.value === event.target.value,
        )
        onChange(next ? next.value : undefined)
      }}
    >
      <option value="">默认</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

/**
 * 颜色输入：棋盘格预览 + 原生取色器 + 文本输入 + 透明度滑杆。
 * 支持 #rrggbb / rgba(...) 等 CSS 颜色；留空表示不设置。
 * 不使用 antd ColorPicker 弹层，保证始终可见。
 */
function ColorField({
  value,
  onChange,
}: {
  value: string | undefined
  onChange: (value: string | undefined) => void
}) {
  const parsed = parseColor(value)
  const base: RgbaColor = parsed ?? { r: 255, g: 255, b: 255, a: 1 }
  const alphaPercent = Math.round(base.a * 100)

  const emit = (next: RgbaColor) => {
    // 不透明时保留更易读的 hex，有透明度时输出 rgba
    onChange(next.a >= 1 ? toHexColor(next) : toRgbaString(next))
  }

  return (
    <div className="lnp-settings__color">
      <div className="lnp-settings__color-row">
        <span
          className="lnp-settings__color-preview"
          title={value ?? '未设置'}
          aria-hidden="true"
        >
          <span
            className="lnp-settings__color-preview-inner"
            style={{ backgroundColor: value ?? 'transparent' }}
          />
        </span>

        <input
          type="color"
          className="lnp-settings__color-input"
          aria-label="选择颜色"
          value={toHexColor(base)}
          onChange={(event) => {
            const next = parseColor(event.target.value)
            if (next) {
              emit({ ...next, a: base.a })
            }
          }}
        />

        <input
          type="text"
          className="lnp-settings__color-text"
          aria-label="颜色值"
          title="支持 #hex / rgb() / rgba()，留空表示不设置"
          placeholder="未设置（支持 rgba）"
          value={value ?? ''}
          onChange={(event) => {
            const next = event.target.value.trim()
            onChange(next.length > 0 ? next : undefined)
          }}
        />
      </div>

      <div className="lnp-settings__color-alpha">
        <input
          type="range"
          className="lnp-settings__color-range"
          aria-label="透明度"
          min={0}
          max={100}
          step={1}
          value={alphaPercent}
          onChange={(event) => {
            emit({ ...base, a: Number(event.target.value) / 100 })
          }}
        />
        <span className="lnp-settings__color-alpha-value">
          {alphaPercent}%
        </span>
      </div>
    </div>
  )
}

function FlexSettings({ node, isRoot, onChange }: SettingsProps<FlexProps>) {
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
          <NativeSelect<FlexJustify>
            value={justifyContent}
            options={JUSTIFY_OPTIONS}
            onChange={(value) => {
              onChange({ justifyContent: value })
            }}
          />
        </Field>

        <Field title="交叉轴对齐">
          <NativeSelect<FlexAlign>
            value={alignItems}
            options={ALIGN_OPTIONS}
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
    </Space>
  )
}

export const flexDefinition: LayoutNodeDefinition<FlexProps> = {
  type: 'flex',
  label: 'Flex 容器',
  canHaveChildren: true,
  defaultProps,
  style: (node, { isRoot, parent }) => {
    const {
      direction,
      flex,
      gap,
      background,
      width,
      height,
      alignItems,
      justifyContent,
    } = node.props

    const style: CSSProperties = {
      display: direction === 'none' ? 'block' : 'flex',
      gap,
      minWidth: 0,
    }

    if (direction !== 'none') {
      style.flexDirection = direction
    }
    if (alignItems) {
      style.alignItems = alignItems
    }
    if (justifyContent) {
      style.justifyContent = justifyContent
    }
    if (background) {
      style.backgroundColor = background
    }
    if (width !== undefined) {
      style.width = width
    }
    if (height !== undefined) {
      style.height = height
      // 覆盖 .lnp-node 的 min-height，保证显式高度生效
      style.minHeight = 0
    }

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
  render: ({ node, children }) => {
    const { text, textColor, fontSize } = node.props
    const hasText = typeof text === 'string' && text.length > 0

    return (
      <>
        {hasText ? (
          <span
            className="lnp-node__text"
            style={{ color: textColor, fontSize }}
          >
            {text}
          </span>
        ) : null}
        {children}
        {node.children.length === 0 && !hasText ? (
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
  }),
  dropOrientation: (node) =>
    node.props.direction === 'row' ? 'horizontal' : 'vertical',
}
