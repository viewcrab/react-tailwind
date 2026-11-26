import { InputNumber, Segmented, Space, Typography } from 'antd'
import type { CSSProperties } from 'react'

import type {
  FlexDirection,
  FlexProps,
  LayoutNodeDefinition,
  SettingsProps,
} from '../types'

const DIRECTION_OPTIONS: { label: string; value: FlexDirection }[] = [
  { label: '横向 row', value: 'row' },
  { label: '纵向 column', value: 'column' },
  { label: '无 none', value: 'none' },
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

function isFlexDirection(value: unknown): value is FlexDirection {
  return value === 'row' || value === 'column' || value === 'none'
}

function FlexSettings({ node, isRoot, onChange }: SettingsProps<FlexProps>) {
  const { direction, flex, gap } = node.props

  return (
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      <div className="lnp-settings__field">
        <Typography.Text strong>布局方向</Typography.Text>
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
      </div>

      <div className="lnp-settings__field">
        <Typography.Text strong>flex 数值</Typography.Text>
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
        <Typography.Text type="secondary">
          {isRoot
            ? '根节点不参与父级 flex 布局，此值会被忽略。'
            : '对应 flex-grow：兄弟节点按数值比例分配剩余空间。'}
        </Typography.Text>
      </div>

      <div className="lnp-settings__field">
        <Typography.Text strong>间距 gap</Typography.Text>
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
        <Typography.Text type="secondary">
          容器内子节点之间的间距（px）。
        </Typography.Text>
      </div>
    </Space>
  )
}

export const flexDefinition: LayoutNodeDefinition<FlexProps> = {
  type: 'flex',
  label: 'Flex 容器',
  canHaveChildren: true,
  defaultProps,
  style: (node, { isRoot }) => {
    const { direction, flex, gap } = node.props
    const style: CSSProperties = {
      display: direction === 'none' ? 'block' : 'flex',
      gap,
      minWidth: 0,
    }

    if (direction !== 'none') {
      style.flexDirection = direction
    }

    if (!isRoot) {
      style.flex = `${flex} 1 0%`
    }

    return style
  },
  render: ({ node, children }) => (
    <>
      {children}
      {node.children.length === 0 ? (
        <div className="lnp-node__empty">空容器 · 点击右上角 + 添加子节点</div>
      ) : null}
    </>
  ),
  Settings: FlexSettings,
  normalizeProps: (raw) => ({
    direction: isFlexDirection(raw.direction)
      ? raw.direction
      : defaultProps.direction,
    flex: toNonNegativeNumber(raw.flex, defaultProps.flex),
    gap: toNonNegativeNumber(raw.gap, defaultProps.gap),
  }),
  dropOrientation: (node) =>
    node.props.direction === 'row' ? 'horizontal' : 'vertical',
}
