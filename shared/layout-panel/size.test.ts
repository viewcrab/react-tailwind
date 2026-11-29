import { describe, expect, it } from 'vitest'

import { formatSize, formatSizeCss, isSizeUnit } from './size'

describe('formatSize', () => {
  it('px / 缺省单位返回数字', () => {
    expect(formatSize(200, undefined)).toBe(200)
    expect(formatSize(200, 'px')).toBe(200)
  })

  it('其它单位返回带单位的字符串', () => {
    expect(formatSize(50, '%')).toBe('50%')
    expect(formatSize(10, 'rem')).toBe('10rem')
    expect(formatSize(30, 'vh')).toBe('30vh')
    expect(formatSize(20, 'vw')).toBe('20vw')
    expect(formatSize(12, 'em')).toBe('12em')
  })

  it('没有数值时返回 undefined', () => {
    expect(formatSize(undefined, 'px')).toBeUndefined()
    expect(formatSize(undefined, '%')).toBeUndefined()
  })
})

describe('formatSizeCss', () => {
  it('始终返回 CSS 字符串', () => {
    expect(formatSizeCss(200, undefined)).toBe('200px')
    expect(formatSizeCss(50, '%')).toBe('50%')
    expect(formatSizeCss(undefined, '%')).toBeUndefined()
  })
})

describe('isSizeUnit', () => {
  it('识别合法单位，拒绝拼写错误', () => {
    expect(isSizeUnit('px')).toBe(true)
    expect(isSizeUnit('rem')).toBe(true)
    expect(isSizeUnit('rm')).toBe(false)
    expect(isSizeUnit(undefined)).toBe(false)
  })
})
