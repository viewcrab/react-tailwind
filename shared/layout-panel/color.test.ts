import { describe, expect, it } from 'vitest'

import { parseColor, toHexColor, toRgbaString } from './color'

describe('parseColor', () => {
  it('解析十六进制颜色', () => {
    expect(parseColor('#f00')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    expect(parseColor('#ff0000')).toEqual({ r: 255, g: 0, b: 0, a: 1 })
    const withAlpha = parseColor('#ff000080')
    expect(withAlpha?.r).toBe(255)
    expect(withAlpha?.g).toBe(0)
    expect(withAlpha?.b).toBe(0)
    expect(withAlpha?.a).toBeCloseTo(0.5)
  })

  it('解析 rgb / rgba', () => {
    expect(parseColor('rgb(0, 128, 255)')).toEqual({
      r: 0,
      g: 128,
      b: 255,
      a: 1,
    })
    expect(parseColor('rgba(255, 0, 0, 0.35)')).toEqual({
      r: 255,
      g: 0,
      b: 0,
      a: 0.35,
    })
    expect(parseColor('rgb(255 0 0 / 50%)')).toEqual({
      r: 255,
      g: 0,
      b: 0,
      a: 0.5,
    })
  })

  it('解析百分比通道与 transparent', () => {
    expect(parseColor('rgb(100%, 0%, 0%)')).toEqual({
      r: 255,
      g: 0,
      b: 0,
      a: 1,
    })
    expect(parseColor('transparent')).toEqual({ r: 0, g: 0, b: 0, a: 0 })
  })

  it('无法识别时返回 null', () => {
    expect(parseColor(undefined)).toBeNull()
    expect(parseColor('')).toBeNull()
    expect(parseColor('not-a-color')).toBeNull()
    expect(parseColor('#ff')).toBeNull()
  })
})

describe('toHexColor / toRgbaString', () => {
  it('输出两位十六进制', () => {
    expect(toHexColor({ r: 255, g: 0, b: 16, a: 1 })).toBe('#ff0010')
    expect(toHexColor({ r: 0, g: 0, b: 0, a: 0.5 })).toBe('#000000')
  })

  it('输出 rgba 并限制范围', () => {
    expect(toRgbaString({ r: 255, g: 0, b: 0, a: 0.5 })).toBe(
      'rgba(255, 0, 0, 0.5)',
    )
    expect(toRgbaString({ r: 300, g: -10, b: 0, a: 2 })).toBe(
      'rgba(255, 0, 0, 1)',
    )
  })
})
