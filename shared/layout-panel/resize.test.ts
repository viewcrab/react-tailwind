import { describe, expect, it } from 'vitest'

import { computeResizeSize, MIN_RESIZE_SIZE } from './resize'

describe('computeResizeSize', () => {
  it('仅宽模式只计算宽度', () => {
    expect(
      computeResizeSize({
        mode: 'width',
        startWidth: 120,
        startHeight: 40,
        startX: 100,
        startY: 100,
        clientX: 160,
        clientY: 200,
      }),
    ).toEqual({ width: 180 })
  })

  it('仅高模式只计算高度', () => {
    expect(
      computeResizeSize({
        mode: 'height',
        startWidth: 120,
        startHeight: 40,
        startX: 100,
        startY: 100,
        clientX: 300,
        clientY: 150,
      }),
    ).toEqual({ height: 90 })
  })

  it('宽高模式同时计算并取整', () => {
    expect(
      computeResizeSize({
        mode: 'both',
        startWidth: 120,
        startHeight: 40,
        startX: 100,
        startY: 100,
        clientX: 180.4,
        clientY: 120.6,
      }),
    ).toEqual({ width: 200, height: 61 })
  })

  it('小于最小尺寸时取最小值', () => {
    expect(
      computeResizeSize({
        mode: 'both',
        startWidth: 100,
        startHeight: 100,
        startX: 200,
        startY: 200,
        clientX: 0,
        clientY: 0,
      }),
    ).toEqual({
      width: MIN_RESIZE_SIZE,
      height: MIN_RESIZE_SIZE,
    })
  })
})
