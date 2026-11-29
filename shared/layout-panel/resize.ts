import type { ResizeMode } from './types'

/** 拖拽调整尺寸时的最小边长（px） */
export const MIN_RESIZE_SIZE = 16

export interface ResizeSize {
  width?: number
  height?: number
}

export interface ResizeGeometry {
  mode: ResizeMode
  startWidth: number
  startHeight: number
  startX: number
  startY: number
  clientX: number
  clientY: number
  minSize?: number
}

/** 根据指针位移计算新尺寸（只在需要调整的方向上返回数值） */
export function computeResizeSize({
  mode,
  startWidth,
  startHeight,
  startX,
  startY,
  clientX,
  clientY,
  minSize = MIN_RESIZE_SIZE,
}: ResizeGeometry): ResizeSize {
  const size: ResizeSize = {}

  if (mode !== 'height') {
    size.width = Math.max(
      minSize,
      Math.round(startWidth + clientX - startX),
    )
  }
  if (mode !== 'width') {
    size.height = Math.max(
      minSize,
      Math.round(startHeight + clientY - startY),
    )
  }

  return size
}
