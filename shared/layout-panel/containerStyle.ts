import type { CSSProperties } from 'react'

import { formatSize } from './size'
import type {
  FlexAlign,
  FlexDirection,
  FlexJustify,
  OverflowValue,
  SizeUnit,
} from './types'

export interface ContainerStyleProps {
  direction: FlexDirection
  gap: number
  background?: string
  width?: number
  widthUnit?: SizeUnit
  height?: number
  heightUnit?: SizeUnit
  alignItems?: FlexAlign
  justifyContent?: FlexJustify
  overflowX?: OverflowValue
  overflowY?: OverflowValue
}

/** flex / root 共用的容器布局样式 */
export function buildContainerStyle(props: ContainerStyleProps): CSSProperties {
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
  } = props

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
    style.width = formatSize(width, widthUnit)
  }
  if (height !== undefined) {
    style.height = formatSize(height, heightUnit)
    // 覆盖 .lnp-node 的 min-height，保证显式高度生效
    style.minHeight = 0
  }
  if (overflowX) {
    style.overflowX = overflowX
  }
  if (overflowY) {
    style.overflowY = overflowY
    // 允许 flex 子项收缩，否则内容会把容器撑开而不是滚动
    style.minHeight = 0
  }

  return style
}
