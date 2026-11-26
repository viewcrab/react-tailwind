import type { CSSProperties } from 'react'

import type { FlexAlign, FlexDirection, FlexJustify } from './types'

export interface ContainerStyleProps {
  direction: FlexDirection
  gap: number
  background?: string
  width?: number
  height?: number
  alignItems?: FlexAlign
  justifyContent?: FlexJustify
}

/** flex / root 共用的容器布局样式 */
export function buildContainerStyle(props: ContainerStyleProps): CSSProperties {
  const {
    direction,
    gap,
    background,
    width,
    height,
    alignItems,
    justifyContent,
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
    style.width = width
  }
  if (height !== undefined) {
    style.height = height
    // 覆盖 .lnp-node 的 min-height，保证显式高度生效
    style.minHeight = 0
  }

  return style
}
